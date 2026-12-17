# Improved code

Version after debugging with AI help. Changes are explained in [bug-fixing.md](bug-fixing.md).

```python
import re

STOP_WORDS = {"a", "an", "the", "and", "or", "for", "with", "in", "on",
              "of", "to", "is", "are", "we", "you", "looking"}


def extract_keywords(text: str) -> set[str]:
    """Lowercase the text, keep word-like tokens, and drop common stop words."""
    tokens = re.findall(r"[a-z0-9+#.]+", text.lower())
    cleaned = {t.strip(".") for t in tokens}
    return {t for t in cleaned if t and t not in STOP_WORDS}


def match_score(resume: str, job: str) -> float:
    """Return the percentage (0-100) of job keywords that also appear in the resume."""
    job_keywords = extract_keywords(job)
    if not job_keywords:
        return 0.0
    resume_keywords = extract_keywords(resume)
    matched = job_keywords & resume_keywords
    return round(len(matched) / len(job_keywords) * 100, 1)


def missing_keywords(resume: str, job: str) -> list[str]:
    """Job keywords that the resume does not mention."""
    return sorted(extract_keywords(job) - extract_keywords(resume))
```

## Result on the same input (run in Python 3)

```
match_score(...)       -> 85.7
missing_keywords(...)  -> ['docker']
```

The new function also tells the user **what is missing** (`docker`), which is more useful than a number alone.

## Honest limitation

This is a simple keyword counter for learning. It does not understand meaning (for example, "JS" vs "JavaScript"). ResumeMatch AI uses an LLM for the deeper analysis, see [project-description.md](../4-ai-mini-project/project-description.md).
