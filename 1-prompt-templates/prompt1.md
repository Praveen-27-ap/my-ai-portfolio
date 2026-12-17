# Prompt 1: Explaining a concept

**Goal:** Understand a technical idea well enough to explain it to someone else.

## ❌ Original prompt

```
Explain REST APIs.
```

**Problems:** No audience, no length, no format. The answer could be a one-liner or a textbook chapter.

## ✅ Improved prompt

```
You are a patient tutor. Explain what a REST API is to a second-year
computer science student who knows basic Python but has never built a web
service.

Include:
1. A real-world analogy (for example, a restaurant).
2. The four main HTTP methods (GET, POST, PUT, DELETE) with one example each.
3. A tiny FastAPI example of fewer than 15 lines.

Keep it under 300 words and end with two practice questions.
```

## 💡 Why it works

| Improvement | Effect |
|---|---|
| Role ("patient tutor") | Sets tone and depth |
| Audience stated | Avoids jargon overload |
| Numbered requirements | Makes the output predictable |
| Length limit | Keeps the answer focused |
| Practice questions | Turns reading into learning |

## 🔁 How to reuse it

Replace "REST API" and the audience with any topic you are learning.
