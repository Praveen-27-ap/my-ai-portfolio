from contextlib import asynccontextmanager
from typing import Annotated
from fastapi import Depends, FastAPI, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse, Response
from starlette.middleware.trustedhost import TrustedHostMiddleware
from sqlalchemy import delete, select
from . import config, demo, llm, pdf, schemas as s, scoring
from .auth import auth_enabled, current_user
from .db import Analysis, Application, Profile, SessionLocal, Version, init_db
from .parsing import ParseError, parse_resume
from .redact import redact


@asynccontextmanager
async def lifespan(app):
    if config.REQUIRE_AUTH and not auth_enabled():
        raise RuntimeError("REQUIRE_AUTH is on but SUPABASE_URL / SUPABASE_ANON_KEY are not set. Refusing to start without login.")
    init_db()
    yield


app = FastAPI(title="ResumeMatch AI", lifespan=lifespan)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=config.ALLOWED_HOSTS)
if config.CORS_ORIGINS:
    app.add_middleware(CORSMiddleware, allow_origins=config.CORS_ORIGINS, allow_methods=["*"], allow_headers=["Authorization", "Content-Type"],
                       expose_headers=["Content-Disposition"])


@app.exception_handler(llm.LLMError)
def llm_error(request: Request, e: llm.LLMError):
    return JSONResponse({"detail": str(e)}, status_code=e.status)


User = Annotated[str, Depends(current_user)]
LOGIN = [Depends(current_user)]  # for routes that need a logged-in user but do not touch the database


def owned(db, model, id: int, uid: str, what: str):
    """Fetch a row only if it belongs to this user. Someone else's row looks exactly like a missing one (404)."""
    row = db.get(model, id)
    if not row or row.user_id != uid:
        raise HTTPException(404, f"{what} not found.")
    return row


def require_consent(consent: bool):
    if not llm.is_demo() and not consent:
        raise HTTPException(400, "Please tick the consent box: this action sends redacted text to Google Gemini.")


@app.get("/api/status")
def status():
    return {"demo": llm.is_demo(), "model": config.GEMINI_MODEL, "auth": auth_enabled()}


@app.post("/api/resume/parse", dependencies=LOGIN)
def parse(file: UploadFile):
    data = file.file.read(config.MAX_FILE_BYTES + 1)
    try:
        return parse_resume(file.filename or "", data)
    except ParseError as e:
        raise HTTPException(422, str(e))
    finally:
        file.file.close()  # discards the temporary upload


ANALYSIS_TASK = """Analyse the resume against the job description.
- required_skills / preferred_skills: short skill names (1-3 words) taken from the job description.
- jd_keywords: 6-15 other important short terms from the job description.
- resume_skills: skills explicitly written in the resume, spelled as in the resume.
- education, experience, projects, certifications, achievements: extract only what the resume states; empty lists if absent.
- strengths, weaknesses, ats_tips: 3-6 concise, specific items each. Do not output any numeric score."""


def run_analysis(resume_text: str, job: s.JobIn) -> dict:
    is_demo = llm.is_demo()
    if is_demo:
        out, scored_text = demo.sample(s.AnalysisLLM), demo.RESUME
    else:
        out = llm.generate(ANALYSIS_TASK, s.AnalysisLLM, resume=resume_text, job_description=job.jd)
        scored_text = resume_text
    scored = scoring.compute(scored_text, out.required_skills, out.preferred_skills, out.jd_keywords, out.resume_skills)
    keep = out.model_dump(exclude={"required_skills", "preferred_skills", "jd_keywords", "resume_skills"})
    return {**scored, **keep, "demo": is_demo}


def analysis_out(a: Analysis, full=False):
    d = {"id": a.id, "created_at": a.created_at.isoformat(), "filename": a.filename, "job_title": a.job_title,
         "company": a.company, "category": a.category, "is_demo": a.is_demo, "score": a.score,
         "missing_count": len(a.result.get("missing_skills", []))}
    if full:
        d.update(result=a.result, resume_text=a.resume_text, jd=a.jd, improvements=a.improvements)
    return d


@app.post("/api/analyze")
def analyze(body: s.AnalyzeIn, uid: User):
    require_consent(body.consent)
    result = run_analysis(body.resume_text, body)
    with SessionLocal() as db:
        a = Analysis(user_id=uid, filename=body.filename, job_title=body.job_title, company=body.company, category=body.category,
                     is_demo=result["demo"], score=result["score"], result=result,
                     resume_text=redact(body.resume_text), jd=redact(body.jd))
        db.add(a); db.commit()
        return analysis_out(a, full=True)


@app.post("/api/compare", dependencies=LOGIN)
def compare(body: s.CompareIn):
    require_consent(body.consent)
    out = []
    for i, job in enumerate(body.jobs):
        r = run_analysis(body.resume_text, job)
        if r["demo"]:  # vary the sample bars so the chart is legible; flagged as demo
            r["score"] = max(0, r["score"] - 11 * i)
        out.append({"job_title": job.job_title or f"Job {i+1}", "company": job.company, **r})
    return out


@app.get("/api/analyses")
def list_analyses(uid: User):
    with SessionLocal() as db:
        return [analysis_out(a) for a in db.scalars(select(Analysis).where(Analysis.user_id == uid).order_by(Analysis.id.desc()))]


@app.get("/api/analyses/{id}")
def get_analysis(id: int, uid: User):
    with SessionLocal() as db:
        a = owned(db, Analysis, id, uid, "Analysis")
        return analysis_out(a, full=True)


@app.delete("/api/analyses/{id}", status_code=204)
def delete_analysis(id: int, uid: User):
    with SessionLocal() as db:
        a = owned(db, Analysis, id, uid, "Analysis")
        db.delete(a); db.commit()


@app.post("/api/analyses/{id}/improvements")
def improvements(id: int, body: s.ConsentIn, uid: User):
    with SessionLocal() as db:
        a = owned(db, Analysis, id, uid, "Analysis")
        if a.improvements and not body.regenerate:
            return a.improvements
        if a.is_demo:
            data = {**demo.sample(s.Improvements).model_dump(), "demo": True}
        else:
            if llm.is_demo():
                raise HTTPException(400, "This is a real analysis but no GEMINI_API_KEY is configured. Add the key and restart.")
            require_consent(body.consent)
            out = llm.generate(
                "Suggest improvements to this resume for the job description: a professional summary, 3-8 achievement-style "
                "bullet rewrites ('before' must be quoted from the resume), project suggestions, keywords to add only if true, "
                "formatting advice and per-section tips.", s.Improvements, resume=a.resume_text, job_description=a.jd)
            data = {**out.model_dump(), "demo": False}
        a.improvements = data
        db.commit()
        return data


TOOLS = {
    "cover-letter": (s.CoverLetter, "Write a tailored cover letter of 250-400 words using only facts from the resume.", ["resume_text", "jd"]),
    "interview-questions": (s.InterviewQuestions, "Generate 10 likely interview questions (Technical, Behavioral, Project, Role-specific) with a short answering tip each.", ["resume_text"]),
    "grammar": (s.GrammarCheck, "Check the text in <input> for grammar, spelling, punctuation and clarity problems. Quote each problem and give a corrected version.", ["text"]),
    "keywords": (s.Keywords, "Extract the important keywords from the text in <input>, grouped as technical, soft, tools and domain.", ["text"]),
    "chat": (s.ChatReply, "You are a resume improvement assistant. Reply to the last user message in the conversation in <input>. Be concrete and concise.", ["messages"]),
    "linkedin": (s.LinkedIn, "Suggest 3 LinkedIn headlines, an About section and profile tips, using only facts from the resume and any current profile text in <input>.", ["resume_text"]),
    "roadmap": (s.Roadmap, "Build a skill-gap learning roadmap for this candidate against the job description (or target role in <input>). 3-6 skills, with steps, a web search query for learning resources and a practice project.", ["resume_text"]),
    "mock-questions": (s.MockQuestions, "Write 5 mock interview questions for this candidate and role, ordered easy to hard.", ["resume_text"]),
    "mock-evaluate": (s.MockEvaluation, "Evaluate the candidate's answer in <input> to the interview question in <question>. Score 0-10. The sample answer must not invent facts; use [placeholders].", ["question", "text"]),
    "career": (s.Career, "Recommend 3-5 suitable job roles with fit (0-100) and next steps, and give an overall career readiness score (0-100) with a short summary.", ["resume_text"]),
}


@app.post("/api/ai/{tool}", dependencies=LOGIN)
def ai_tool(tool: str, body: s.ToolIn):
    if tool not in TOOLS:
        raise HTTPException(404, "Unknown tool.")
    schema, task, required = TOOLS[tool]
    labels = {"resume_text": "resume text", "jd": "job description", "text": "text", "question": "question", "messages": "message"}
    for f in required:
        v = getattr(body, f)
        if not (v.strip() if isinstance(v, str) else v):
            raise HTTPException(422, f"Please provide the {labels[f]} first.")
    if llm.is_demo():
        return {"demo": True, "data": demo.sample(schema).model_dump()}
    require_consent(body.consent)
    convo = "\n".join(f"{m.role}: {m.content}" for m in body.messages[-12:])
    out = llm.generate(task, schema, resume=body.resume_text, job_description=body.jd, question=body.question,
                       input=body.text or convo)
    return {"demo": False, "data": out.model_dump()}


@app.post("/api/builder/pdf", dependencies=LOGIN)
def builder_pdf(body: s.PdfIn):
    return Response(pdf.render(body.data, body.template), media_type="application/pdf",
                    headers={"Content-Disposition": 'attachment; filename="resume.pdf"'})


def version_out(v: Version):
    return {"id": v.id, "name": v.name, "template": v.template, "data": v.data, "updated_at": v.updated_at.isoformat()}


@app.get("/api/versions")
def list_versions(uid: User):
    with SessionLocal() as db:
        return [version_out(v) for v in db.scalars(select(Version).where(Version.user_id == uid).order_by(Version.id.desc()))]


@app.post("/api/versions", status_code=201)
def create_version(body: s.VersionIn, uid: User):
    with SessionLocal() as db:
        v = Version(user_id=uid, **body.model_dump()); db.add(v); db.commit()
        return version_out(v)


@app.put("/api/versions/{id}")
def update_version(id: int, body: s.VersionIn, uid: User):
    with SessionLocal() as db:
        v = owned(db, Version, id, uid, "Version")
        for k, val in body.model_dump().items():
            setattr(v, k, val)
        db.commit()
        return version_out(v)


@app.delete("/api/versions/{id}", status_code=204)
def delete_version(id: int, uid: User):
    with SessionLocal() as db:
        v = owned(db, Version, id, uid, "Version")
        db.delete(v); db.commit()


def app_out(a: Application):
    return {k: getattr(a, k) for k in ("id", "company", "role", "status", "applied_on", "link", "notes")}


@app.get("/api/applications")
def list_apps(uid: User):
    with SessionLocal() as db:
        return [app_out(a) for a in db.scalars(select(Application).where(Application.user_id == uid).order_by(Application.id.desc()))]


@app.post("/api/applications", status_code=201)
def create_app(body: s.ApplicationIn, uid: User):
    with SessionLocal() as db:
        a = Application(user_id=uid, **body.model_dump()); db.add(a); db.commit()
        return app_out(a)


@app.put("/api/applications/{id}")
def update_app(id: int, body: s.ApplicationIn, uid: User):
    with SessionLocal() as db:
        a = owned(db, Application, id, uid, "Application")
        for k, val in body.model_dump().items():
            setattr(a, k, val)
        db.commit()
        return app_out(a)


@app.delete("/api/applications/{id}", status_code=204)
def delete_app(id: int, uid: User):
    with SessionLocal() as db:
        a = owned(db, Application, id, uid, "Application")
        db.delete(a); db.commit()


@app.get("/api/profile")
def get_profile(uid: User):
    with SessionLocal() as db:
        p = db.scalar(select(Profile).where(Profile.user_id == uid))
        return p.data if p else s.ProfileIn().model_dump()


@app.put("/api/profile")
def put_profile(body: s.ProfileIn, uid: User):
    with SessionLocal() as db:
        p = db.scalar(select(Profile).where(Profile.user_id == uid))
        if p:
            p.data = body.model_dump()
        else:
            db.add(Profile(user_id=uid, data=body.model_dump()))
        db.commit()
        return body


@app.delete("/api/data", status_code=204)
def delete_all(uid: User):
    """Deletes only the logged-in user's own data."""
    with SessionLocal() as db:
        for m in (Analysis, Version, Application, Profile):
            db.execute(delete(m).where(m.user_id == uid))
        db.commit()


DIST = (config.ROOT / "frontend" / "dist").resolve()


@app.get("/{path:path}", include_in_schema=False)
def spa(path: str):
    if path.startswith("api/") or path == "api":
        raise HTTPException(404, "Not found.")
    f = (DIST / path).resolve()
    if path and f.is_file() and f.is_relative_to(DIST):
        return FileResponse(f)
    if (DIST / "index.html").is_file():
        return FileResponse(DIST / "index.html")
    return Response("Frontend not built. Run: cd frontend && npm install && npm run build", media_type="text/plain")
