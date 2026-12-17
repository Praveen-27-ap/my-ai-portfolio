import io
import pytest
from fastapi.testclient import TestClient
from app import config, demo, llm, schemas as s
from app.main import TOOLS, app

RESUME = "Skills: Python, SQL. Education: B.E. Experience: built APIs for two years. mail me@x.com"
JD = "We need a Python developer who knows SQL and Docker very well."
BODY = {"resume_text": RESUME, "jd": JD, "job_title": "Dev"}


@pytest.fixture
def c():
    with TestClient(app, base_url="http://localhost") as client:
        client.delete("/api/data")
        yield client


@pytest.fixture
def live(monkeypatch):
    monkeypatch.setattr(config, "GEMINI_API_KEY", "fake")
    seen = []

    def fake(task, schema, **ctx):
        seen.append(schema)
        return demo.sample(schema)

    monkeypatch.setattr(llm, "generate", fake)
    return seen


def test_demo_analysis_crud(c):
    r = c.post("/api/analyze", json=BODY)
    assert r.status_code == 200 and r.json()["is_demo"]
    assert "me@x.com" not in r.json()["resume_text"]
    i = r.json()["id"]
    assert c.post(f"/api/analyses/{i}/improvements", json={}).json()["demo"]
    assert c.delete(f"/api/analyses/{i}").status_code == 204
    assert c.get(f"/api/analyses/{i}").status_code == 404


def test_consent_required(c, live):
    assert c.post("/api/analyze", json=BODY).status_code == 400
    assert not live
    r = c.post("/api/analyze", json={**BODY, "consent": True})
    assert r.status_code == 200 and not r.json()["is_demo"]


def test_llm_error_is_not_demo(c, monkeypatch):
    monkeypatch.setattr(config, "GEMINI_API_KEY", "fake")

    def boom(*a, **k):
        raise llm.LLMError("Gemini rate limit", 429)

    monkeypatch.setattr(llm, "generate", boom)
    r = c.post("/api/analyze", json={**BODY, "consent": True})
    assert r.status_code == 429 and "rate limit" in r.json()["detail"]
    assert c.get("/api/analyses").json() == []


def test_redaction_at_provider(monkeypatch):
    captured = {}

    class Models:
        def generate_content(self, **kw):
            captured.update(kw)
            return type("R", (), {"text": '{"reply":"ok"}'})

    class Client:
        def __init__(self, **kw):
            self.models = Models()

    monkeypatch.setattr("google.genai.Client", Client)
    llm.generate("x", s.ChatReply, resume="call +91 98765 43210 or me@x.com")
    assert "98765" not in captured["contents"] and "me@x.com" not in captured["contents"]


@pytest.mark.parametrize("tool", list(TOOLS))
def test_tools_demo(c, tool):
    r = c.post(f"/api/ai/{tool}", json={"resume_text": "r", "jd": "j", "text": "t", "question": "q", "messages": [{"role": "user", "content": "hi"}]})
    assert r.status_code == 200 and r.json()["demo"] is True


def test_compare(c):
    r = c.post("/api/compare", json={"resume_text": RESUME, "jobs": [{"jd": JD}, {"jd": JD}]})
    assert r.status_code == 200 and len(r.json()) == 2
    assert c.post("/api/compare", json={"resume_text": RESUME, "jobs": [{"jd": JD}] * 4}).status_code == 422


def test_applications(c):
    a = c.post("/api/applications", json={"company": "Acme", "role": "SDE"}).json()
    r = c.put(f"/api/applications/{a['id']}", json={"company": "Acme", "role": "SDE", "status": "Offer"})
    assert r.json()["status"] == "Offer"
    assert c.delete(f"/api/applications/{a['id']}").status_code == 204


def test_versions_and_pdf(c):
    import pdfplumber
    data = {"name": "Test Person", "summary": "Backend <dev> & builder"}
    v = c.post("/api/versions", json={"name": "v1", "data": data}).json()
    assert c.get("/api/versions").json()[0]["id"] == v["id"]
    for t in ("modern", "classic", "compact"):
        r = c.post("/api/builder/pdf", json={"template": t, "data": data})
        with pdfplumber.open(io.BytesIO(r.content)) as p:
            assert "Backend <dev> & builder" in p.pages[0].extract_text()


def test_profile_and_wipe(c):
    c.put("/api/profile", json={"name": "A"})
    assert c.get("/api/profile").json()["name"] == "A"
    c.delete("/api/data")
    assert c.get("/api/profile").json()["name"] == ""


def test_bad_host():
    with TestClient(app, base_url="http://evil.example") as client:
        assert client.get("/api/status").status_code == 400
