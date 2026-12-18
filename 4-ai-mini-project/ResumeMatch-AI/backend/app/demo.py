"""Static sample content for Demo mode (no API key). Never derived from the user's resume."""
from . import schemas as s

RESUME = """Alex Sample
alex.sample@example.com
Education
B.E. Computer Science, Example University, 2022 - 2026
Experience
Software Engineering Intern, Northwind Labs, 2025
- Built REST APIs in Python and FastAPI serving 12k users
- Reduced report generation time by 40% using PostgreSQL indexing
- Wrote pytest suites and used Git for code review
Skills
Python, FastAPI, PostgreSQL, Git, React, SQL, Figma
Projects
- StudyBuddy: a React and FastAPI app for scheduling study groups (2024)
Certifications
- Example Cloud Fundamentals
"""

DATA = {
    s.AnalysisLLM: dict(
        required_skills=["Python", "FastAPI", "SQL", "Docker", "Git"], preferred_skills=["AWS", "React"],
        jd_keywords=["REST APIs", "PostgreSQL", "testing", "CI/CD", "microservices", "code review"],
        resume_skills=["Python", "FastAPI", "PostgreSQL", "Git", "React", "SQL", "Figma"],
        education=[dict(degree="B.E. Computer Science", institution="Example University", dates="2022 - 2026")],
        experience=[dict(title="Software Engineering Intern", company="Northwind Labs", dates="2025", highlights=["Built REST APIs serving 12k users", "Cut report time by 40%"])],
        projects=[dict(name="StudyBuddy", description="React and FastAPI app for scheduling study groups")],
        certifications=["Example Cloud Fundamentals"], achievements=[],
        strengths=["Direct backend experience with Python and FastAPI", "Quantified impact in the internship bullets"],
        weaknesses=["No containerisation (Docker) evidence", "No cloud deployment experience described"],
        ats_tips=["Use standard section headings", "Mirror exact job-description terms where they are true for you", "Keep a single-column layout"]),
    s.Improvements: dict(
        summary="Computer Science graduate with internship experience building REST APIs in Python and FastAPI, focused on backend performance and tested code.",
        bullets=[dict(before="Wrote pytest suites and used Git for code review", after="Improved release confidence by writing pytest suites covering [add number] endpoints and reviewing changes through Git pull requests", why="Leads with the outcome; uses a placeholder instead of inventing a number.")],
        projects=[dict(name="StudyBuddy", suggestion="State the problem, your own contribution and one measurable result.")],
        keywords=["microservices (only if true)", "CI/CD (only if true)"], formatting=["Keep to one page", "Use one date format throughout"],
        sections=[dict(section="Skills", tip="Group into Languages, Frameworks and Tools.")]),
    s.CoverLetter: dict(letter="Dear Hiring Manager,\n\n[SAMPLE LETTER - Demo mode] I am applying for the Backend Engineer role at Example Corp. During my internship at Northwind Labs I built REST APIs in Python and FastAPI...\n\nSincerely,\nAlex Sample"),
    s.InterviewQuestions: dict(questions=[dict(category="Technical", question="How would you design a paginated REST endpoint?", tip="Discuss cursor vs offset pagination."), dict(category="Behavioral", question="Tell me about a bug that was hard to find.", tip="Use the STAR structure."), dict(category="Project", question="What would you change about StudyBuddy?", tip="Show reflection on trade-offs.")]),
    s.GrammarCheck: dict(summary="Sample check of sample text.", issues=[dict(original="Responsible for make reports", suggestion="Responsible for making reports", reason="Gerund is needed after 'for'.")]),
    s.Keywords: dict(technical=["Python", "REST APIs", "SQL"], soft=["Communication", "Ownership"], tools=["Docker", "Git", "AWS"], domain=["SaaS"]),
    s.ChatReply: dict(reply="This is a canned Demo mode reply. Add a GEMINI_API_KEY to .env and restart the app to chat about your actual resume."),
    s.LinkedIn: dict(headlines=["CS Graduate | Python & FastAPI Backend Developer", "Aspiring Backend Engineer building reliable APIs"], about="I build backend services with Python and FastAPI. (Sample text.)", tips=["Add a clear photo", "Feature two projects"]),
    s.Roadmap: dict(items=[dict(skill="Docker", priority="High", weeks=3, steps=["Learn images and containers", "Write a Dockerfile for a FastAPI app", "Use docker compose with PostgreSQL"], search_query="docker for beginners python", practice_project="Containerise a small FastAPI + Postgres app"), dict(skill="AWS", priority="Medium", weeks=4, steps=["IAM basics", "Deploy to a managed service", "Set up logging"], search_query="aws fundamentals deploy web app", practice_project="Deploy the containerised app")]),
    s.MockQuestions: dict(questions=["Walk me through an API you built.", "How do you find and fix a slow database query?", "Describe a time you received critical code review feedback."]),
    s.MockEvaluation: dict(score=7, feedback="Sample evaluation - this does not assess the answer you typed.", strengths=["Clear structure"], improvements=["Add a measurable result"], sample_answer="At my internship, reports took too long to generate. I profiled the query, added an index and cut the time by 40%."),
    s.Career: dict(readiness_score=68, readiness_summary="Sample: solid backend base; deployment skills are the main gap.", roles=[dict(title="Backend Developer", fit=82, why="Python/FastAPI experience", next_steps=["Learn Docker", "Deploy one project"]), dict(title="Full-stack Developer", fit=70, why="React plus FastAPI project", next_steps=["Build a larger React app"]), dict(title="Data Engineer", fit=55, why="SQL and PostgreSQL basics", next_steps=["Learn an orchestration tool"])]),
}


def sample(schema):
    return schema.model_validate(DATA[schema])
