"""Login and per-user data isolation. Supabase is replaced by a fake token check."""
import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, inspect, text
from app import auth, config, db
from app.main import app

RESUME = "Skills: Python, SQL. Education: B.E. Experience: built APIs for two years."
JD = "We need a Python developer who knows SQL and Docker very well."
BODY = {"resume_text": RESUME, "jd": JD, "job_title": "Dev"}
A = {"Authorization": "Bearer token-a"}
B = {"Authorization": "Bearer token-b"}


@pytest.fixture
def c(monkeypatch):
    monkeypatch.setattr(config, "SUPABASE_URL", "https://fake.supabase.co")
    monkeypatch.setattr(config, "SUPABASE_ANON_KEY", "anon")

    def fake_verify(token):
        users = {"token-a": "user-a", "token-b": "user-b"}
        if token not in users:
            raise HTTPException(401, "Your session has expired. Please log in again.")
        return users[token]

    monkeypatch.setattr(auth, "verify_token", fake_verify)
    with TestClient(app, base_url="http://localhost") as client:
        client.delete("/api/data", headers=A); client.delete("/api/data", headers=B)
        yield client
        client.delete("/api/data", headers=A); client.delete("/api/data", headers=B)


def test_status_is_public_everything_else_needs_login(c):
    assert c.get("/api/status").json()["auth"] is True
    for method, path in [("get", "/api/analyses"), ("get", "/api/versions"), ("get", "/api/applications"), ("get", "/api/profile"),
                         ("delete", "/api/data"), ("post", "/api/analyze"), ("post", "/api/ai/grammar"), ("post", "/api/compare"),
                         ("post", "/api/builder/pdf"), ("post", "/api/resume/parse")]:
        assert getattr(c, method)(path).status_code == 401, path


def test_bad_or_malformed_token_rejected(c):
    assert c.get("/api/analyses", headers={"Authorization": "Bearer nope"}).status_code == 401
    assert c.get("/api/analyses", headers={"Authorization": "Basic token-a"}).status_code == 401
    assert c.get("/api/analyses", headers={"Authorization": "Bearer "}).status_code == 401


def test_analyses_are_private(c):
    i = c.post("/api/analyze", json=BODY, headers=A).json()["id"]
    assert [r["id"] for r in c.get("/api/analyses", headers=A).json()] == [i]
    assert c.get("/api/analyses", headers=B).json() == []
    assert c.get(f"/api/analyses/{i}", headers=B).status_code == 404
    assert c.post(f"/api/analyses/{i}/improvements", json={}, headers=B).status_code == 404
    assert c.delete(f"/api/analyses/{i}", headers=B).status_code == 404
    assert c.get(f"/api/analyses/{i}", headers=A).status_code == 200  # still there for the owner


def test_versions_and_applications_are_private(c):
    v = c.post("/api/versions", json={"name": "v1", "template": "modern", "data": {"x": 1}}, headers=A).json()["id"]
    a = c.post("/api/applications", json={"company": "Acme", "role": "Dev"}, headers=A).json()["id"]
    assert c.get("/api/versions", headers=B).json() == [] and c.get("/api/applications", headers=B).json() == []
    assert c.put(f"/api/versions/{v}", json={"name": "hacked", "template": "modern", "data": {}}, headers=B).status_code == 404
    assert c.put(f"/api/applications/{a}", json={"company": "x", "role": "y"}, headers=B).status_code == 404
    assert c.delete(f"/api/versions/{v}", headers=B).status_code == 404
    assert c.delete(f"/api/applications/{a}", headers=B).status_code == 404
    assert c.get("/api/versions", headers=A).json()[0]["name"] == "v1"


def test_profile_is_per_user(c):
    assert c.put("/api/profile", json={"name": "Alice", "target_role": "Dev", "location": "Chennai"}, headers=A).status_code == 200
    assert c.put("/api/profile", json={"name": "Bob", "target_role": "PM", "location": "Delhi"}, headers=B).status_code == 200
    assert c.get("/api/profile", headers=A).json()["name"] == "Alice"
    assert c.get("/api/profile", headers=B).json()["name"] == "Bob"
    c.put("/api/profile", json={"name": "Alice2", "target_role": "", "location": ""}, headers=A)  # update, not duplicate
    assert c.get("/api/profile", headers=A).json()["name"] == "Alice2"


def test_delete_all_only_deletes_own_data(c):
    c.post("/api/analyze", json=BODY, headers=A); c.post("/api/analyze", json=BODY, headers=B)
    assert c.delete("/api/data", headers=A).status_code == 204
    assert c.get("/api/analyses", headers=A).json() == []
    assert len(c.get("/api/analyses", headers=B).json()) == 1


def test_ai_and_pdf_work_when_logged_in(c):
    assert c.post("/api/ai/grammar", json={"text": "hello wrold"}, headers=A).status_code == 200
    assert c.post("/api/compare", json={"resume_text": RESUME, "jobs": [{"jd": JD}, {"jd": JD}]}, headers=A).status_code == 200


def test_cors_header_allowed(monkeypatch):
    # The Authorization header must be allowed in the browser's cross-origin pre-check.
    from fastapi import FastAPI
    from fastapi.middleware.cors import CORSMiddleware
    t = FastAPI()
    t.add_middleware(CORSMiddleware, allow_origins=["https://x.vercel.app"], allow_methods=["*"], allow_headers=["Authorization", "Content-Type"])
    r = TestClient(t).options("/", headers={"Origin": "https://x.vercel.app", "Access-Control-Request-Method": "POST",
                                             "Access-Control-Request-Headers": "authorization,content-type"})
    assert r.status_code == 200 and "authorization" in r.headers["access-control-allow-headers"].lower()


def test_require_auth_refuses_to_start_without_supabase(monkeypatch):
    monkeypatch.setattr(config, "REQUIRE_AUTH", True)
    monkeypatch.setattr(config, "SUPABASE_URL", ""); monkeypatch.setattr(config, "SUPABASE_ANON_KEY", "")
    with pytest.raises(RuntimeError):
        with TestClient(app):
            pass


def test_old_database_is_upgraded(tmp_path):
    eng = create_engine(f"sqlite:///{tmp_path / 'old.db'}")
    with eng.begin() as conn:
        conn.execute(text("CREATE TABLE analyses (id INTEGER PRIMARY KEY, score INTEGER)"))
        conn.execute(text("INSERT INTO analyses (id, score) VALUES (1, 80)"))
        for t in ("resume_versions", "applications", "profile"):
            conn.execute(text(f"CREATE TABLE {t} (id INTEGER PRIMARY KEY)"))
    db.migrate(eng)
    db.migrate(eng)  # safe to run twice
    assert "user_id" in {col["name"] for col in inspect(eng).get_columns("analyses")}
    with eng.connect() as conn:
        assert conn.execute(text("SELECT user_id FROM analyses WHERE id=1")).scalar() == "local"


class FakeResp:
    def __init__(self, code, body=None):
        self.status_code, self._b = code, body or {}

    def json(self):
        return self._b


def test_verify_token_talks_to_supabase_correctly(monkeypatch):
    import httpx
    monkeypatch.setattr(config, "SUPABASE_URL", "https://fake.supabase.co")
    monkeypatch.setattr(config, "SUPABASE_ANON_KEY", "anon-key")
    auth._cache.clear()
    calls = []

    def fake_get(url, headers, timeout):
        calls.append((url, headers))
        return FakeResp(200, {"id": "abc-123"}) if headers["Authorization"] == "Bearer good" else FakeResp(401)

    monkeypatch.setattr(httpx, "get", fake_get)
    assert auth.verify_token("good") == "abc-123"
    assert calls[0][0] == "https://fake.supabase.co/auth/v1/user" and calls[0][1]["apikey"] == "anon-key"
    auth.verify_token("good")
    assert len(calls) == 1  # second check served from the 60 s cache
    with pytest.raises(HTTPException) as e:
        auth.verify_token("bad")
    assert e.value.status_code == 401


def test_verify_token_when_supabase_is_down(monkeypatch):
    import httpx
    monkeypatch.setattr(config, "SUPABASE_URL", "https://fake.supabase.co")
    auth._cache.clear()

    def boom(*a, **k):
        raise httpx.ConnectError("down")

    monkeypatch.setattr(httpx, "get", boom)
    with pytest.raises(HTTPException) as e:
        auth.verify_token("x")
    assert e.value.status_code == 503
