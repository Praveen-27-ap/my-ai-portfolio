# Prompt 2: Generating code

**Goal:** Get a working, readable function instead of a vague snippet.

## 1. ❌ Original prompt (before)

```
Write code to check if a resume matches a job.
```

**Problems:** No language, no inputs or outputs, no definition of "matches".

## 2. ✅ Improved prompt (after)

```
Write a Python 3.10 function match_score(resume: str, job: str) -> float.

Requirements:
- Return the percentage (0 to 100, one decimal place) of job keywords that
  also appear in the resume.
- Ignore upper/lower case and punctuation.
- Ignore common stop words such as "the", "and", "for".
- Return 0.0 if the job text has no keywords.
- Use only the standard library.
- Add type hints and a short docstring.

After the code, show 3 example calls with expected output.
```

## 3. 📤 Output from the original prompt

<details>
<summary>Show the full output</summary>

````markdown
Here's a self-contained Python script that scores a resume against a job description. It combines TF-IDF text similarity with a skill-overlap check and lists which required skills are missing. It needs `scikit-learn` (`pip install scikit-learn`).

```python
import re
import sys
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

# Extend this set with skills relevant to your field.
SKILLS = {
    "python", "r", "sql", "java", "c++", "javascript", "react", "node.js",
    "machine learning", "deep learning", "statistics", "data analysis",
    "pandas", "numpy", "scikit-learn", "tensorflow", "pytorch",
    "flask", "django", "aws", "docker", "kubernetes", "git",
    "tableau", "power bi", "excel", "rest api", "postgresql", "mongodb",
}


def normalize(text: str) -> str:
    text = text.lower()
    text = re.sub(r"[^a-z0-9+#.\- ]", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def extract_skills(text: str) -> set[str]:
    text = normalize(text)
    found = set()
    for skill in SKILLS:
        pattern = r"(?<![a-z0-9])" + re.escape(skill) + r"(?![a-z0-9])"
        if re.search(pattern, text):
            found.add(skill)
    return found


def match_resume(resume: str, job: str, text_weight: float = 0.4) -> dict:
    # Text similarity: how closely the wording of the two documents overlaps.
    vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2), sublinear_tf=True)
    tfidf = vectorizer.fit_transform([normalize(resume), normalize(job)])
    text_sim = float(cosine_similarity(tfidf[0], tfidf[1])[0, 0])

    # Skill overlap: share of the job's required skills found in the resume.
    job_skills = extract_skills(job)
    resume_skills = extract_skills(resume)
    matched = job_skills & resume_skills
    missing = job_skills - resume_skills
    skill_score = len(matched) / len(job_skills) if job_skills else 0.0

    score = text_weight * text_sim + (1 - text_weight) * skill_score
    return {
        "score_percent": round(score * 100, 1),
        "text_similarity": round(text_sim, 3),
        "skill_overlap": round(skill_score, 3),
        "matched_skills": sorted(matched),
        "missing_skills": sorted(missing),
    }


if __name__ == "__main__":
    if len(sys.argv) != 3:
        print("Usage: python resume_match.py resume.txt job.txt")
        sys.exit(1)

    with open(sys.argv[1], encoding="utf-8") as f:
        resume_text = f.read()
    with open(sys.argv[2], encoding="utf-8") as f:
        job_text = f.read()

    result = match_resume(resume_text, job_text)
    print(f"Match score: {result['score_percent']}%")
    print(f"Text similarity: {result['text_similarity']}")
    print(f"Skill overlap: {result['skill_overlap']}")
    print("Matched skills:", ", ".join(result["matched_skills"]) or "none")
    print("Missing skills:", ", ".join(result["missing_skills"]) or "none")
```

Usage:

```bash
python resume_match.py resume.txt job.txt
```

Notes:
- The score is 40% text similarity and 60% skill overlap by default. Adjust `text_weight` or the `SKILLS` set to fit your domain.
- Skill matching is keyword-based, so it won't recognize synonyms such as "ML" for "machine learning" unless you add them. For better semantic matching, you could replace the TF-IDF step with sentence embeddings, such as the `sentence-transformers` library.
- The single-letter skill `r` can match loosely in some text, so check the matched list if it matters for your resumes.
````

</details>

## 4. 📤 Output from the improved prompt

<details>
<summary>Show the full output</summary>

````markdown
```python
import re

_STOP_WORDS = frozenset({
    "a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "has",
    "have", "in", "is", "it", "of", "on", "or", "that", "the", "to", "we",
    "will", "with", "you", "your", "our",
})


def match_score(resume: str, job: str) -> float:
    """Return the percentage of unique job keywords that appear in the resume.

    Matching ignores case and punctuation, and skips common stop words.
    The result is between 0.0 and 100.0, rounded to one decimal place.
    Returns 0.0 if the job text contains no keywords.
    """
    def words(text: str) -> set[str]:
        return set(re.findall(r"[a-z0-9]+", text.lower()))

    job_keywords = words(job) - _STOP_WORDS
    if not job_keywords:
        return 0.0

    matched = len(job_keywords & words(resume))
    return round(matched / len(job_keywords) * 100, 1)
```

Example calls:

```python
>>> match_score(
...     "Experienced Python developer with SQL and Docker skills.",
...     "Python developer needed: SQL, Docker, and Kubernetes experience.",
... )
57.1

>>> match_score(
...     "Data analyst skilled in R and statistics.",
...     "Looking for a data analyst with R, Python, and machine learning.",
... )
42.9

>>> match_score("Any resume text at all.", "The and for!")
0.0
```

Notes on the choices:
- Keywords are unique words, so a job term repeated in the posting counts once.
- Splitting on non-alphanumeric characters means "C++" becomes "c" and "Node.js" becomes "node" and "js".
- The stop word list is a small hand-picked set. Extend `_STOP_WORDS` if you need more filtering.
````

</details>

## 5. 🔍 Comparison

| Point | Original prompt | Improved prompt |
|---|---|---|
| What was built | A full command-line script using TF-IDF and a fixed skill list | The single function that was asked for |
| Dependencies | Needs scikit-learn | Standard library only |
| Signature | `match_resume(...)` returning a dictionary | `match_score(resume, job) -> float` |
| Score on the example in [bug-fixing.md](../2-ai-coding/bug-fixing.md) | 60.1 (does not match "REST APIs" to its "rest api" skill) | 75.0 (counts "looking" as a keyword) |
| Example calls | Command-line usage only | Three, with outputs; the two non-zero values (57.1 and 42.9) were run and are correct |

## 6. 📊 Quality score

| Criterion (1 to 5) | Original | Improved |
|---|---|---|
| Relevance to the goal | 4 | 5 |
| Completeness | 2 | 5 |
| Correctness (checked) | 4 | 4 |
| Fit for the audience and context | 2 | 5 |
| Format and usability | 3 | 5 |
| **Total (out of 25)** | **15** | **24** |

## 7. 💡 Why the improved prompt works better

The original prompt left the language, inputs, scoring rule and libraries to guesswork. The improved prompt fixed all four, so the answer can be tested against the request.

It states the language, the function signature, the edge cases and the output format. The result of this kind of prompt is the code in [2-ai-coding/improved-code.md](../2-ai-coding/improved-code.md).

---

*Outputs were generated on 24 December 2026 with Claude Haiku, each prompt in a separate fresh session, and are reproduced unedited. Scores are an AI-assisted assessment using the rubric above. See [how this was tested](README.md).*
