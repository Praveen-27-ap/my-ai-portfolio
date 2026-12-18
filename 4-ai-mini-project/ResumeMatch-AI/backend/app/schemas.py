from typing import Any, Literal
from pydantic import BaseModel, Field


# ---------- structured LLM outputs ----------
class Education(BaseModel):
    degree: str
    institution: str
    dates: str


class Experience(BaseModel):
    title: str
    company: str
    dates: str
    highlights: list[str]


class Project(BaseModel):
    name: str
    description: str


class AnalysisLLM(BaseModel):
    required_skills: list[str]
    preferred_skills: list[str]
    jd_keywords: list[str]
    resume_skills: list[str]
    education: list[Education]
    experience: list[Experience]
    projects: list[Project]
    certifications: list[str]
    achievements: list[str]
    strengths: list[str]
    weaknesses: list[str]
    ats_tips: list[str]


class BulletRewrite(BaseModel):
    before: str
    after: str
    why: str


class ProjectTip(BaseModel):
    name: str
    suggestion: str


class SectionTip(BaseModel):
    section: str
    tip: str


class Improvements(BaseModel):
    summary: str
    bullets: list[BulletRewrite]
    projects: list[ProjectTip]
    keywords: list[str]
    formatting: list[str]
    sections: list[SectionTip]


class CoverLetter(BaseModel):
    letter: str


class InterviewQ(BaseModel):
    category: str
    question: str
    tip: str


class InterviewQuestions(BaseModel):
    questions: list[InterviewQ]


class GrammarIssue(BaseModel):
    original: str
    suggestion: str
    reason: str


class GrammarCheck(BaseModel):
    summary: str
    issues: list[GrammarIssue]


class Keywords(BaseModel):
    technical: list[str]
    soft: list[str]
    tools: list[str]
    domain: list[str]


class ChatReply(BaseModel):
    reply: str


class LinkedIn(BaseModel):
    headlines: list[str]
    about: str
    tips: list[str]


class RoadmapStep(BaseModel):
    skill: str
    priority: Literal["High", "Medium", "Low"]
    weeks: int
    steps: list[str]
    search_query: str
    practice_project: str


class Roadmap(BaseModel):
    items: list[RoadmapStep]


class MockQuestions(BaseModel):
    questions: list[str]


class MockEvaluation(BaseModel):
    score: int = Field(ge=0, le=10)
    feedback: str
    strengths: list[str]
    improvements: list[str]
    sample_answer: str


class Role(BaseModel):
    title: str
    fit: int = Field(ge=0, le=100)
    why: str
    next_steps: list[str]


class Career(BaseModel):
    readiness_score: int = Field(ge=0, le=100)
    readiness_summary: str
    roles: list[Role]


# ---------- API requests ----------
class JobIn(BaseModel):
    jd: str = Field(min_length=30, max_length=30000)
    job_title: str = Field(default="", max_length=300)
    company: str = Field(default="", max_length=300)
    category: str = Field(default="", max_length=100)


class AnalyzeIn(JobIn):
    resume_text: str = Field(min_length=50, max_length=60000)
    filename: str = Field(default="", max_length=300)
    consent: bool = False


class CompareIn(BaseModel):
    resume_text: str = Field(min_length=50, max_length=60000)
    jobs: list[JobIn] = Field(min_length=2, max_length=3)
    consent: bool = False


class ConsentIn(BaseModel):
    consent: bool = False
    regenerate: bool = False


class ChatMsg(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=20000)


class ToolIn(BaseModel):
    resume_text: str = Field(default="", max_length=60000)
    jd: str = Field(default="", max_length=30000)
    text: str = Field(default="", max_length=30000)
    question: str = Field(default="", max_length=5000)
    messages: list[ChatMsg] = Field(default=[], max_length=40)
    consent: bool = False


class VersionIn(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    template: Literal["modern", "classic", "compact"] = "modern"
    data: dict[str, Any]


class ResumeDoc(BaseModel):
    class Edu(BaseModel):
        degree: str = ""
        institution: str = ""
        dates: str = ""
        details: str = ""

    class Exp(BaseModel):
        title: str = ""
        company: str = ""
        dates: str = ""
        bullets: str = ""

    class Proj(BaseModel):
        name: str = ""
        tech: str = ""
        bullets: str = ""

    name: str = ""
    headline: str = ""
    email: str = ""
    phone: str = ""
    location: str = ""
    links: str = ""
    summary: str = ""
    skills: str = ""
    education: list[Edu] = []
    experience: list[Exp] = []
    projects: list[Proj] = []
    certifications: str = ""
    achievements: str = ""
    languages: str = ""


class PdfIn(BaseModel):
    template: Literal["modern", "classic", "compact"] = "modern"
    data: ResumeDoc


class ApplicationIn(BaseModel):
    company: str = Field(min_length=1, max_length=300)
    role: str = Field(min_length=1, max_length=300)
    status: Literal["Saved", "Applied", "Interviewing", "Offer", "Rejected"] = "Saved"
    applied_on: str = Field(default="", max_length=20)
    link: str = Field(default="", max_length=1000)
    notes: str = Field(default="", max_length=10000)


class ProfileIn(BaseModel):
    name: str = Field(default="", max_length=200)
    target_role: str = Field(default="", max_length=200)
    location: str = Field(default="", max_length=200)
