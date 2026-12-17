# Prompt 2: Generating code

**Goal:** Get a working, readable function instead of a vague snippet.

## ❌ Original prompt

```
Write code to check if a resume matches a job.
```

**Problems:** No language, no inputs or outputs, no definition of "matches".

## ✅ Improved prompt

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

## 💡 Why it works

It states the language, the function signature, the edge cases and the output format. The result of this kind of prompt is the code in [2-ai-coding/improved-code.md](../2-ai-coding/improved-code.md).
