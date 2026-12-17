# ResumeMatch AI: project description

## 🎯 What is it?

ResumeMatch AI is a web application that compares a **resume** with a **job description**, produces a match result, and presents it on a visual dashboard.

## ❓ Problem

Job seekers often do not know how closely their resume fits a job posting, or which skills are missing. Checking this by hand is slow and inconsistent.

## 💡 Solution

1. The user signs in.
2. The user uploads a resume; the app extracts the text.
3. The user pastes a job description.
4. An AI match engine compares them.
5. A results dashboard shows the match and gaps.

A clearly labelled **demo mode** lets the app run without an LLM API key, which is useful for classroom demonstrations.

## 🧰 Technology stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Tailwind CSS, shadcn/ui, Framer Motion, Recharts |
| Backend | FastAPI (Python) |
| Database and auth | Supabase (PostgreSQL) |
| AI | Google Gemini (configurable LLM) |

## 🏗️ How the parts connect

```
Browser (React)  →  FastAPI backend  →  Gemini LLM
       │                   │
       └───── Supabase (auth + database) ─────┘
```

## 🤝 How AI helped build it

The project was built in phases with Claude's help. Phase 1 and 2 covered the foundation and core user journey (authentication, resume upload and extraction, job description input, the AI match engine and the results dashboard).

## 🚧 Project status (please check and edit before publishing)

- [ ] Backend runs locally
- [ ] Frontend runs locally
- [ ] Demo mode works
- [ ] Live Gemini mode tested with a real API key
- [ ] Authentication tested

Tick only what you have actually verified. Anything unticked should be described as "planned" or "in progress".

## ⚠️ Limitations

- Match results from an LLM are an estimate and can be wrong.
- The score is not a guarantee of interview success.
- Resume files with complex layouts may extract poorly.

## 🔗 Source code

See [ResumeMatch-AI/](ResumeMatch-AI/).
