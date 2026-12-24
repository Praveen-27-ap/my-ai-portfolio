# Prompt 3: Debugging

**Goal:** Find out why code gives a wrong answer.

## 1. ❌ Original prompt (before)

```
My code is wrong, fix it.
```

**Problems:** The AI cannot see what "wrong" means. It has no code, no expected result and no actual result.

> The function from [original-code.md](../2-ai-coding/original-code.md) was pasted under this prompt. The same material was given to both versions, so only the instructions differ.

## 2. ✅ Improved prompt (after)

```
I have a Python function that should return the percentage of job keywords
found in a resume. It returns 30.0 for the example below, but I expected a
value above 80.

Code:
<paste the function here>

Input:
resume = "Python developer with FastAPI and React experience. Built REST APIs."
job    = "Looking for a Python developer: FastAPI, React, Docker, REST APIs."

Please:
1. Explain the cause of each bug in plain language.
2. Show the corrected code.
3. Suggest two test cases that would have caught these bugs.
```

## 3. 📤 Output from the original prompt

<details>
<summary>Show the full output</summary>

````markdown
The main problems are in how the text is split and compared:

1. **`split(" ")` only splits on single spaces.** Tabs, newlines, and runs of multiple spaces leave empty strings or glued words in the list.
2. **Punctuation and case break matches.** `"Python,"` won't match `"python"`, so a resume and job posting that clearly share a skill can score as no match.
3. **Repeated job words are counted every time.** If the posting says "python" three times, one resume mention can be counted three times, so the score measures repetition rather than skill coverage.
4. **Empty job text causes a `ZeroDivisionError`.**
5. **Lookups are slow on long texts.** `w in list` scans the whole list each time. A set makes each lookup constant-time.

Here is a fixed version:

```python
import re

def tokenize(text):
    # Lowercase, keep letters, digits, and + # . (so c++, c#, node.js survive)
    tokens = re.findall(r"[a-z0-9+#.]+", text.lower())
    # Strip trailing dots from sentence punctuation, drop empties
    return {t.strip(".") for t in tokens if t.strip(".")}

def match_score(resume, job):
    resume_words = tokenize(resume)
    job_words = tokenize(job)
    if not job_words:
        return 0.0
    matched = job_words & resume_words
    return len(matched) / len(job_words) * 100
```

Example: `match_score("Python, SQL and c++ developer", "Looking for python, C++ and Docker.")` returns `66.67` (2 of 3 unique job terms matched).

If you want repeated job terms to count separately, replace the sets with lists and iterate over `job_tokens` as your original code did. Tell me if you'd rather match on phrases like "machine learning" or use stemming ("analysis" vs "analyze"), since that needs a different approach.
````

</details>

## 4. 📤 Output from the improved prompt

<details>
<summary>Show the full output</summary>

````markdown
## What went wrong

I traced your example by hand. The function finds 3 matches out of 10 job words, which gives 30.0. There are four separate causes:

1. **Punctuation is glued to words.** `split(" ")` leaves the trailing punctuation attached, so `"developer:"`, `"FastAPI,"` and `"React,"` never equal their resume counterparts (`"developer"`, `"FastAPI"`, `"React"`). `"APIs."` matches only because both texts happen to have the same trailing period, which is a coincidence.
2. **Filler words count in the denominator.** `"Looking"`, `"for"` and `"a"` are not skills or keywords, but they still count as job words, so the denominator is 10 instead of the 7 real keywords.
3. **Matching is case-sensitive.** `"python"` in a job posting would not match `"Python"` on a resume. This doesn't affect your example, but it would produce wrong scores on real input.
4. **Whitespace splitting is fragile.** `split(" ")` creates empty strings from double spaces and misses newlines and tabs. An empty job string also causes a `ZeroDivisionError`.

Fixing only the punctuation gives 6/10 = 60, which is still below 80. Your expected value of "above 80" needs the stop-word removal too. With all fixes, the result is 6/7 ≈ 85.7.

## Corrected code

```python
import re

# Common filler words that are not skills. Extend this list as needed.
STOPWORDS = {
    "a", "an", "and", "are", "be", "for", "in", "is", "of", "on",
    "or", "our", "the", "to", "we", "will", "with", "you", "looking",
}

def tokenize(text):
    # Lowercase, then keep runs of letters, digits, "+" and "#".
    # This drops ":", ",", "." and whitespace, and keeps "c++" and "c#".
    return set(re.findall(r"[a-z0-9+#]+", text.lower()))

def match_score(resume, job):
    resume_words = tokenize(resume)
    job_keywords = tokenize(job) - STOPWORDS  # unique keywords only
    if not job_keywords:
        return 0.0
    matched = job_keywords & resume_words
    return len(matched) / len(job_keywords) * 100
```

Tracing your example through this version: the job keywords are python, developer, fastapi, react, docker, rest and apis (7 in total). Six of them appear in the resume, so the score is 85.71.

Note that `tokenize` splits `node.js` into `node` and `js`. Handle that separately if your keyword list needs it.

## Two tests that would have caught these bugs

```python
import pytest

def test_punctuation_and_case_are_ignored():
    # Old code: 0.0, because "developer:" != "developer," and so on.
    assert match_score("Python developer, FastAPI.", "python developer: fastapi") == 100.0

def test_stop_words_are_not_counted():
    # Old code: 40.0 (2 of 5 words), because "Looking", "for" and "a" count.
    assert match_score("Python developer", "Looking for a Python developer") == 100.0
```

You can also add a regression test for your original example, `assert match_score(resume, job) == pytest.approx(600 / 7)`, which pins the expected 85.71.
````

</details>

## 5. 🔍 Comparison

| Point | Original prompt | Improved prompt |
|---|---|---|
| Diagnosis | General list of possible problems | Traces why this example gives 30.0 (3 of 10 words) |
| Stop words | Not identified | Identified |
| Fixed code on the example (expected above 80) | **60.0**, still wrong | **85.7**, meets the expectation |
| Claimed example result | Says 66.67; running it gives **50.0** | Claims about the old code (0.0 and 40.0) are correct |
| Tests | None | Two, plus one regression test |

## 6. 📊 Quality score

| Criterion (1 to 5) | Original | Improved |
|---|---|---|
| Relevance to the goal | 4 | 5 |
| Completeness | 3 | 5 |
| Correctness (checked) | 2 | 5 |
| Fit for the audience and context | 3 | 5 |
| Format and usability | 4 | 4 |
| **Total (out of 25)** | **16** | **24** |

## 7. 💡 Why the improved prompt works better

The original prompt included the code but not the input or the expected result, so the AI could not tell when the fix was good enough. The improved prompt gave it a target to check against.

A good debugging prompt always includes: **the code, the input, the expected output, the actual output**. The full walkthrough is in [bug-fixing.md](../2-ai-coding/bug-fixing.md).

---

*Outputs were generated on 24 December 2026 with Claude Haiku, each prompt in a separate fresh session, and are reproduced unedited. Scores are an AI-assisted assessment using the rubric above. See [how this was tested](README.md).*
