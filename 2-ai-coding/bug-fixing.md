# Bug fixing walkthrough

**Problem:** [original-code.md](original-code.md) returned `30.0` for a resume that clearly matched most of the job.

## 🔍 Step 1: Reproduce the bug

```python
resume = "Python developer with FastAPI and React experience. Built REST APIs."
job = "Looking for a Python developer: FastAPI, React, Docker, REST APIs."
match_score(resume, job)   # 30.0, expected above 80
```

## 🐛 Step 2: Find the causes (with AI help)

I used the debugging prompt from [prompt3.md](../1-prompt-templates/prompt3.md). The issues it helped me identify:

| # | Bug | Example from my data |
|---|---|---|
| 1 | **Case sensitive** comparison | `"Python"` and `"python"` are treated as different |
| 2 | **Punctuation stays attached** to words | `"FastAPI,"` (job) does not equal `"FastAPI"` (resume); `"developer:"` does not equal `"developer"` |
| 3 | **Stop words count** in the score | Words like "for" and "a" make the denominator bigger |
| 4 | **Repeated words** are counted several times | A word repeated in the job text is counted again |

I checked bug 1 myself:

```
match_score("python fastapi", "Python FastAPI")
original -> 0.0      improved -> 100.0
```

## 🛠️ Step 3: Fix

- Lowercase everything.
- Use a regular expression to extract word-like tokens (this removes commas and colons).
- Remove a small list of stop words.
- Use Python **sets** so each keyword counts once.
- Return `0.0` if the job text has no keywords (a safety check).

## ✅ Step 4: Verify

| Input | Original | Improved |
|---|---|---|
| Example resume + job above | 30.0 | 85.7 |
| `"python fastapi"` vs `"Python FastAPI"` | 0.0 | 100.0 |
| Empty job text | 0.0 | 0.0 |

These values are real outputs from running both versions.

## 📝 Step 5: Tests I would add

```python
def test_case_insensitive():
    assert match_score("python", "Python") == 100.0

def test_punctuation_ignored():
    assert match_score("fastapi", "FastAPI,") == 100.0

def test_empty_job_returns_zero():
    assert match_score("python", "") == 0.0

def test_missing_keywords():
    assert missing_keywords("python", "Python Docker") == ["docker"]
```

> Note: these tests are written as examples. Run them with `pytest` before claiming they pass.

## 🎓 Lessons learned

1. Always give AI the input, expected output **and** actual output.
2. Do not trust a fix until you run it.
3. Real text is messy (case, punctuation), so test with realistic examples.
