"""Deterministic match scoring. The LLM only proposes term lists; every number here is computed locally."""
import re
from .redact import EMAIL

WEIGHTS = {"required_skills": 40, "keywords": 25, "preferred_skills": 10, "sections": 15, "readability": 10}
LABELS = {"required_skills": "Required skills", "keywords": "Keywords", "preferred_skills": "Preferred skills",
          "sections": "Resume sections", "readability": "ATS readability"}

ALIASES = [
    {"javascript", "js"}, {"typescript", "ts"}, {"postgresql", "postgres"}, {"kubernetes", "k8s"},
    {"machine learning", "ml"}, {"amazon web services", "aws"}, {"google cloud", "gcp"},
    {"react", "react.js", "reactjs"}, {"node.js", "nodejs"}, {"rest", "rest api", "rest apis", "restful"},
    {"ci/cd", "cicd", "ci cd"}, {"natural language processing", "nlp"}, {"go", "golang"},
]


def contains(text: str, term: str) -> bool:
    t = " ".join(term.lower().split())
    if not t:
        return False
    variants = {t}
    for group in ALIASES:
        if t in group:
            variants |= group
    hay = " ".join(text.lower().split())
    return any(re.search(r"(?<![a-z0-9+#])" + re.escape(v) + r"(?![a-z0-9+#])", hay) for v in variants)


def dedupe(terms: list[str]) -> list[str]:
    seen, out = set(), []
    for t in terms:
        k = " ".join(t.lower().split())
        if k and k not in seen:
            seen.add(k)
            out.append(t.strip())
    return out


def split(text: str, terms: list[str]):
    hit, miss = [], []
    for t in dedupe(terms):
        (hit if contains(text, t) else miss).append(t)
    return hit, miss


def section_checks(text: str) -> dict[str, bool]:
    low = text.lower()
    return {
        "Email address": bool(EMAIL.search(text)) or "[email]" in low,
        "Education": bool(re.search(r"\b(education|academic)", low)),
        "Experience": bool(re.search(r"\b(experience|employment|internships?)\b", low)),
        "Skills": bool(re.search(r"\bskills?\b", low)),
        "Projects or certifications": bool(re.search(r"\b(projects?|certifications?)\b", low)),
    }


def readability_checks(text: str) -> dict[str, bool]:
    words = len(text.split())
    return {
        "Length between 200 and 1000 words": 200 <= words <= 1000,
        "Uses bullet points": len(re.findall(r"(?m)^\s*[•●▪◦\-*–]\s+\S", text)) >= 3,
        "Has quantified results": len(re.findall(r"\b\d+(?:\.\d+)?\s?(?:%|x\b|\+|k\b|users|hours|ms\b)", text.lower())) >= 2,
        "Uses dates": bool(re.search(r"\b(?:19|20)\d{2}\b", text)),
        "Few unusual characters": sum(ord(c) > 0x2500 for c in text) < 10,
    }


def compute(text: str, required: list[str], preferred: list[str], keywords: list[str], resume_skills: list[str]) -> dict:
    req_hit, req_miss = split(text, required)
    pref_hit, pref_miss = split(text, preferred)
    kw_hit, kw_miss = split(text, keywords)
    sec, read = section_checks(text), readability_checks(text)

    def ratio(h, m):
        return len(h) / (len(h) + len(m)) if h or m else None

    raw = {
        "required_skills": (ratio(req_hit, req_miss), f"{len(req_hit)} of {len(req_hit)+len(req_miss)} found"),
        "keywords": (ratio(kw_hit, kw_miss), f"{len(kw_hit)} of {len(kw_hit)+len(kw_miss)} found"),
        "preferred_skills": (ratio(pref_hit, pref_miss), f"{len(pref_hit)} of {len(pref_hit)+len(pref_miss)} found"),
        "sections": (sum(sec.values()) / len(sec), f"{sum(sec.values())} of {len(sec)} checks passed"),
        "readability": (sum(read.values()) / len(read), f"{sum(read.values())} of {len(read)} checks passed"),
    }
    applicable = sum(WEIGHTS[k] for k, (r, _) in raw.items() if r is not None)
    cats, total = [], 0.0
    for k, (r, detail) in raw.items():
        weight = round(WEIGHTS[k] * 100 / applicable, 1) if r is not None else 0
        pts = (r or 0) * WEIGHTS[k] * 100 / applicable
        total += pts
        cats.append({"key": k, "label": LABELS[k], "weight": weight, "score": round((r or 0) * 100),
                     "points": round(pts, 1), "detail": detail if r is not None else "Not applicable (weight redistributed)",
                     "applicable": r is not None})
    jd_terms = {t.lower() for t in required + preferred}
    additional = [s for s in dedupe(resume_skills) if s.lower() not in jd_terms and contains(text, s)]
    return {
        "score": int(total + 0.5), "categories": cats,
        "formula": "score = " + " + ".join(f"{c['weight']:g}% x {c['label']} ({c['score']}%)" for c in cats if c["applicable"]),
        "matching_skills": dedupe(req_hit + pref_hit), "missing_skills": dedupe(req_miss + pref_miss),
        "additional_skills": additional, "keywords_present": kw_hit, "keywords_absent": kw_miss,
        "checks": {**sec, **read},
    }
