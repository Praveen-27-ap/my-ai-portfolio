import os
from pathlib import Path
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[2]
load_dotenv(ROOT / ".env")

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "").strip() or "gemini-3.8-flash"
DATABASE_URL = os.getenv("DATABASE_URL", "").strip() or f"sqlite:///{(ROOT / 'backend' / 'resumematch.db').as_posix()}"
ALLOWED_HOSTS = [h.strip() for h in os.getenv("ALLOWED_HOSTS", "127.0.0.1,localhost").split(",") if h.strip()]
MAX_FILE_BYTES = 5 * 1024 * 1024
# Browser origins allowed to call the API from another domain (comma separated), e.g. your Vercel URL.
# Empty = no cross-origin access (fine when the frontend is served by this same server).
CORS_ORIGINS = [o.strip().rstrip("/") for o in os.getenv("CORS_ORIGINS", "").split(",") if o.strip()]

# --- Authentication (Supabase Auth) ---
# Both are PUBLIC values (the anon/publishable key is designed to be visible in a browser). Never put the service_role key here.
# Leave empty for local single-user mode (no login).
SUPABASE_URL = os.getenv("SUPABASE_URL", "").strip().rstrip("/")
SUPABASE_ANON_KEY = os.getenv("SUPABASE_ANON_KEY", "").strip()
# Set to true on a public deployment: the server refuses to start unless login is configured.
REQUIRE_AUTH = os.getenv("REQUIRE_AUTH", "").strip().lower() in ("1", "true", "yes")
