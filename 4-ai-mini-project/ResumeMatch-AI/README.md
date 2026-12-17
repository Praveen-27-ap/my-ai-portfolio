# ResumeMatch-AI source code

📁 **Put your project source code in this folder** (for example `frontend/`, `backend/`, `README.md`, `.env.example`).

## Before you upload

- ❌ Do **not** upload `.env` files, API keys, Supabase service keys or passwords.
- ❌ Do **not** upload `node_modules/`, `venv/` or build folders (the root `.gitignore` already skips them).
- ✅ Do upload a `.env.example` with fake placeholder values.

## Suggested structure

```
ResumeMatch-AI/
├── frontend/        # React + TypeScript app
├── backend/         # FastAPI app
├── .env.example     # variable names only, no real values
└── README.md        # how to install and run
```

## How to run (fill in from your real project)

```
# Backend
cd backend
pip install -r requirements.txt
uvicorn main:app --reload

# Frontend
cd frontend
npm install
npm run dev
```

> Replace these commands if your project uses different ones.
