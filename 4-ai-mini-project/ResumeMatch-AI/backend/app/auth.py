"""Login check. The browser logs in with Supabase Auth and sends its access token as 'Authorization: Bearer <token>'.
We ask Supabase who the token belongs to, so passwords never touch this server and we do not need any secret key."""
import hashlib
import logging
import time
import httpx
from fastapi import Header, HTTPException
from . import config

log = logging.getLogger("resumematch.auth")
LOCAL_USER = "local"          # used only when login is not configured (local single-user mode)
_CACHE_SECONDS = 60
_cache: dict[str, tuple[float, str]] = {}


def auth_enabled() -> bool:
    return bool(config.SUPABASE_URL and config.SUPABASE_ANON_KEY)


def verify_token(token: str) -> str:
    """Return the Supabase user id for a valid access token, else raise HTTPException(401)."""
    key = hashlib.sha256(token.encode()).hexdigest()
    hit = _cache.get(key)
    if hit and hit[0] > time.monotonic():
        return hit[1]
    try:
        r = httpx.get(f"{config.SUPABASE_URL}/auth/v1/user", timeout=10,
                      headers={"apikey": config.SUPABASE_ANON_KEY, "Authorization": f"Bearer {token}"})
    except httpx.HTTPError as e:
        log.warning("Supabase auth unreachable: %s", type(e).__name__)
        raise HTTPException(503, "Login service is unreachable right now. Try again in a moment.")
    if r.status_code in (401, 403):
        raise HTTPException(401, "Your session has expired. Please log in again.")
    if r.status_code != 200 or not r.json().get("id"):
        log.warning("Unexpected Supabase auth response %s", r.status_code)
        raise HTTPException(503, "Login service returned an unexpected response.")
    uid = str(r.json()["id"])
    if len(_cache) > 2000:
        _cache.clear()
    _cache[key] = (time.monotonic() + _CACHE_SECONDS, uid)
    return uid


def current_user(authorization: str | None = Header(None)) -> str:
    """FastAPI dependency: the id of the logged-in user (or 'local' when login is not configured)."""
    if not auth_enabled():
        return LOCAL_USER
    scheme, _, token = (authorization or "").partition(" ")
    if scheme.lower() != "bearer" or not token.strip():
        raise HTTPException(401, "Please log in to continue.")
    return verify_token(token.strip())
