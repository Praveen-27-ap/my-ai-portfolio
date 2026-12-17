# Prompt 3: Debugging

**Goal:** Find out why code gives a wrong answer.

## ❌ Original prompt

```
My code is wrong, fix it.
```

**Problems:** The AI cannot see what "wrong" means. It has no code, no expected result and no actual result.

## ✅ Improved prompt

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

## 💡 Why it works

A good debugging prompt always includes: **the code, the input, the expected output, the actual output**. The full walkthrough is in [bug-fixing.md](../2-ai-coding/bug-fixing.md).
