"""Provider tests. The mock server checks request format only, not any real service."""
import json
import os
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import pytest

from src.ai.assistant import answer
from src.ai.providers import AIConfigError, AIError, get_provider


class Mock(BaseHTTPRequestHandler):
    seen: list = []
    reply = (200, {})

    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        Mock.seen.append((self.path, {k.lower(): v for k, v in self.headers.items()}, body))
        status, payload = Mock.reply
        self.send_response(status)
        self.end_headers()
        self.wfile.write(payload if isinstance(payload, bytes) else json.dumps(payload).encode())

    def log_message(self, *args):
        pass


@pytest.fixture
def server(monkeypatch):
    monkeypatch.setenv("NO_PROXY", "127.0.0.1")
    monkeypatch.setenv("no_proxy", "127.0.0.1")
    srv = ThreadingHTTPServer(("127.0.0.1", 0), Mock)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    Mock.seen.clear()
    yield f"http://127.0.0.1:{srv.server_port}/v1"
    srv.shutdown()


HISTORY = [{"role": "user", "content": "Is this a fair price?"}]


def openai_env(url, **extra):
    return {"AI_PROVIDER": "openai_compatible", "AI_BASE_URL": url, "AI_MODEL": "stand-in", **extra}


def test_no_settings_means_no_provider():
    assert get_provider({}) is None
    assert get_provider({"AI_PROVIDER": "none", "GEMINI_API_KEY": "x"}) is None


def test_auto_detection():
    assert get_provider({"GEMINI_API_KEY": "x"}).name == "Google Gemini"
    p = get_provider({"OPENAI_BASE_URL": "http://h/v1", "OPENAI_MODEL": "m", "OPENAI_API_KEY": "k"})
    assert (p.name, p.api_key) == ("OpenAI-compatible endpoint", "k")


def test_openai_key_is_not_sent_to_a_different_url():
    p = get_provider({"AI_BASE_URL": "http://h/v1", "AI_MODEL": "m", "OPENAI_API_KEY": "secret"})
    assert p.api_key == ""


@pytest.mark.parametrize("env", [
    {"AI_PROVIDER": "gemini"},
    {"AI_PROVIDER": "openai_compatible"},
    {"AI_PROVIDER": "openai_compatible", "AI_BASE_URL": "ftp://x", "AI_MODEL": "m"},
    {"AI_PROVIDER": "something-else"},
])
def test_bad_configuration(env):
    with pytest.raises(AIConfigError):
        get_provider(env)


def test_openai_request_format(server):
    Mock.reply = (200, {"choices": [{"message": {"content": "mock reply"}}]})
    provider = get_provider(openai_env(server, AI_API_KEY="abc"))
    assert answer(provider, HISTORY, {"estimate": 4.5}) == "mock reply"
    path, headers, body = Mock.seen[0]
    assert path == "/v1/chat/completions"
    assert headers["authorization"] == "Bearer abc"
    assert body["model"] == "stand-in"
    assert body["messages"][0]["role"] == "system" and "4.5" in body["messages"][0]["content"]
    assert body["messages"][-1] == HISTORY[0]


def test_gemini_request_format(server):
    Mock.reply = (200, {"candidates": [{"content": {"parts": [{"text": "mock reply"}]}}]})
    provider = get_provider({"GEMINI_API_KEY": "abc", "GEMINI_BASE_URL": server, "GEMINI_MODEL": "m1"})
    assert answer(provider, HISTORY, None) == "mock reply"
    path, headers, body = Mock.seen[0]
    assert path == "/v1/models/m1:generateContent"
    assert headers["x-goog-api-key"] == "abc"
    assert body["contents"][0]["parts"][0]["text"] == HISTORY[0]["content"]


@pytest.mark.parametrize("reply", [
    (401, {"error": "bad key"}), (429, {}), (500, {}), (302, {}),
    (200, b"not json"), (200, {"unexpected": True}), (200, {"choices": [{"message": {"content": ""}}]}),
])
def test_errors_raise_and_never_leak_the_key(server, reply):
    Mock.reply = reply
    with pytest.raises(AIError) as info:
        answer(get_provider(openai_env(server, AI_API_KEY="SECRET123")), HISTORY, None)
    assert "SECRET123" not in str(info.value)


def test_unreachable_endpoint(monkeypatch):
    monkeypatch.setenv("no_proxy", "127.0.0.1")
    with pytest.raises(AIError, match="Could not reach"):
        answer(get_provider(openai_env("http://127.0.0.1:9/v1")), HISTORY, None)


@pytest.mark.skipif(not os.getenv("RUN_LIVE_GEMINI"), reason="set RUN_LIVE_GEMINI=<your key> to run")
def test_live_gemini():
    provider = get_provider({"GEMINI_API_KEY": os.environ["RUN_LIVE_GEMINI"]})
    assert answer(provider, HISTORY, None)
