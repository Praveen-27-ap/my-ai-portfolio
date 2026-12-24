"""AI provider adapters. Nothing here is needed for price prediction.

To support another API, add a class with `name`, `describe()` and `chat()`,
then register it in PROVIDERS.
"""
import os
from dataclasses import dataclass
from typing import Mapping

import requests

GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta"
GEMINI_MODEL = "gemini-3.8-flash"
TIMEOUT = 60


class AIError(RuntimeError):
    """A problem that is safe to show to the user (never contains the API key)."""


class AIConfigError(AIError):
    pass


def _post(url: str, headers: dict, payload: dict) -> dict:
    try:
        # No redirects: an API key must not be forwarded to another host.
        r = requests.post(url, headers=headers, json=payload, timeout=TIMEOUT, allow_redirects=False)
    except requests.Timeout:
        raise AIError("The AI service did not answer in time.")
    except requests.RequestException as e:
        raise AIError(f"Could not reach the AI service ({type(e).__name__}). Check the base URL and your connection.")
    if r.status_code != 200:
        hint = {400: "The request or API key was rejected.", 401: "Check the API key.",
                403: "Check the API key and its permissions.", 404: "Check the base URL and model name.",
                429: "Rate limit or quota reached."}.get(r.status_code, "Try again later.")
        raise AIError(f"AI service returned HTTP {r.status_code}. {hint}")
    try:
        return r.json()
    except ValueError:
        raise AIError("AI service returned a response that is not JSON.")


@dataclass
class GeminiProvider:
    api_key: str
    model: str
    base_url: str
    name = "Google Gemini"

    @classmethod
    def from_env(cls, env: Mapping[str, str]) -> "GeminiProvider":
        key = env.get("GEMINI_API_KEY", "")
        if not key:
            raise AIConfigError("GEMINI_API_KEY is not set.")
        return cls(key, env.get("GEMINI_MODEL") or GEMINI_MODEL, env.get("GEMINI_BASE_URL") or GEMINI_BASE)

    def describe(self) -> str:
        return f"{self.name}, model {self.model}"

    def chat(self, system: str, messages: list[dict]) -> str:
        payload = {
            "systemInstruction": {"parts": [{"text": system}]},
            "contents": [{"role": "model" if m["role"] == "assistant" else "user",
                          "parts": [{"text": m["content"]}]} for m in messages],
        }
        url = f"{self.base_url.rstrip('/')}/models/{self.model}:generateContent"
        data = _post(url, {"x-goog-api-key": self.api_key}, payload)
        try:
            parts = data["candidates"][0]["content"]["parts"]
            text = "".join(p.get("text", "") for p in parts if not p.get("thought")).strip()
        except (KeyError, IndexError, TypeError, AttributeError):
            raise AIError("Gemini returned no answer (it may have been blocked).")
        if not text:
            raise AIError("Gemini returned an empty answer.")
        return text


@dataclass
class OpenAICompatibleProvider:
    """Any server that implements POST {base_url}/chat/completions."""
    api_key: str
    model: str
    base_url: str
    name = "OpenAI-compatible endpoint"

    @classmethod
    def from_env(cls, env: Mapping[str, str]) -> "OpenAICompatibleProvider":
        base = env.get("AI_BASE_URL") or env.get("OPENAI_BASE_URL", "")
        model = env.get("AI_MODEL") or env.get("OPENAI_MODEL", "")
        if not base or not model:
            raise AIConfigError("Set AI_BASE_URL and AI_MODEL for an OpenAI-compatible endpoint.")
        if not base.startswith(("http://", "https://")):
            raise AIConfigError("AI_BASE_URL must start with http:// or https://.")
        # Only send OPENAI_API_KEY to the URL it was configured with.
        key = env.get("AI_API_KEY", "")
        if not key and not env.get("AI_BASE_URL"):
            key = env.get("OPENAI_API_KEY", "")
        return cls(key, model, base)

    def describe(self) -> str:
        return f"{self.name}, model {self.model}"

    def chat(self, system: str, messages: list[dict]) -> str:
        headers = {"Authorization": f"Bearer {self.api_key}"} if self.api_key else {}
        payload = {"model": self.model, "messages": [{"role": "system", "content": system}, *messages]}
        data = _post(f"{self.base_url.rstrip('/')}/chat/completions", headers, payload)
        try:
            text = (data["choices"][0]["message"]["content"] or "").strip()
        except (KeyError, IndexError, TypeError, AttributeError):
            raise AIError("The endpoint's response does not follow the chat-completions format.")
        if not text:
            raise AIError("The endpoint returned an empty answer.")
        return text


PROVIDERS = {"gemini": GeminiProvider, "openai_compatible": OpenAICompatibleProvider}


def get_provider(env: Mapping[str, str] | None = None):
    """Return the configured provider, or None when AI is switched off or unconfigured.

    Raises AIConfigError when a provider is selected but its settings are incomplete.
    """
    env = os.environ if env is None else env
    choice = (env.get("AI_PROVIDER") or "").strip().lower()
    if not choice:  # auto-detect
        if env.get("AI_BASE_URL") or env.get("OPENAI_BASE_URL"):
            choice = "openai_compatible"
        elif env.get("GEMINI_API_KEY"):
            choice = "gemini"
        else:
            return None
    if choice == "none":
        return None
    if choice not in PROVIDERS:
        raise AIConfigError(f"Unknown AI_PROVIDER '{choice}'. Use one of: {', '.join(PROVIDERS)}, none.")
    return PROVIDERS[choice].from_env(env)
