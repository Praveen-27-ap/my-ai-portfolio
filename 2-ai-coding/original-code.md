# Original code

This was my first version of a function for ResumeMatch AI's matching idea: what percentage of the job description's words appear in the resume?

```python
def match_score(resume, job):
    resume_words = resume.split(" ")
    job_words = job.split(" ")
    count = 0
    for w in job_words:
        if w in resume_words:
            count += 1
    return count / len(job_words) * 100
```

## What it does

1. Splits both texts into words by spaces.
2. Counts how many job words are in the resume.
3. Returns that count as a percentage of all job words.

## Test input

```python
resume = "Python developer with FastAPI and React experience. Built REST APIs."
job = "Looking for a Python developer: FastAPI, React, Docker, REST APIs."
```

## Actual result (run in Python 3)

```
30.0
```

I expected a much higher score, because the resume clearly mentions Python, FastAPI, React, REST and APIs. That mismatch is the bug hunt in [bug-fixing.md](bug-fixing.md).
