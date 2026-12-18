# ResumeMatch AI

Match a resume against a job description, see the gaps, improve the wording and build a new resume. Runs locally in your browser.

## Run it

You need **Python 3.10 or newer**. Node.js is *not* needed: the frontend is already built.

**Windows**
1. Unzip the folder.
2. Double-click `run.bat` (the first run installs packages and takes a minute or two).
3. Open http://127.0.0.1:8000

**Mac / Linux**
```bash
cd resumematch-ai
bash run.sh
```
Then open http://127.0.0.1:8000 (another port: `PORT=8010 bash run.sh`).

## Turn on real AI

Without a key the app runs in **Demo mode**: AI features return fixed, labelled sample results.

1. Go to https://aistudio.google.com/apikey, sign in and click **Create API key**.
2. Open `.env` in this folder (created on first run; or copy `.env.example` to `.env`).
3. Set `GEMINI_API_KEY=your-key`.
4. Stop the app (Ctrl+C) and start it again.

`GEMINI_MODEL` defaults to `gemini-3.8-flash`; change it in `.env` if your key has a different model. Never commit or share `.env`.

## Use PostgreSQL or Supabase (optional)

Set `DATABASE_URL` in `.env`, e.g. `postgresql://USER:PASSWORD@HOST:5432/postgres` (in Supabase: **Connect** > connection string). Tables are created on startup. Empty means SQLite at `backend/resumematch.db`.

## Login and private data (for public deployments)

With `SUPABASE_URL` and `SUPABASE_ANON_KEY` set (backend) and `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` set (frontend build), people sign up and log in with Supabase Auth (passwords are handled and hashed by Supabase, never by this app). The browser sends its login token to the API; the API asks Supabase who it belongs to and only ever reads or writes that person's rows (`user_id` column). `supabase/rls.sql` adds Row Level Security as a second layer. Without these variables the app behaves exactly as before (local, no login). Data saved before login existed belongs to the user `local` and is not visible to logged-in users.

## Architecture

```
frontend/  Vite + React + TypeScript + Tailwind + shadcn-pattern components
  src/pages/        one file per screen
  src/components/   layout, shared widgets, ui/
  dist/             production build, served by FastAPI
backend/   FastAPI
  app/main.py       HTTP routes, serves frontend/dist
  app/llm.py        the only module that calls the LLM (swap providers here)
  app/scoring.py    deterministic match score
  app/parsing.py    PDF (pdfplumber) and DOCX (python-docx) text extraction
  app/redact.py     email / phone redaction
  app/pdf.py        resume PDF rendering (reportlab)
  app/auth.py       checks the Supabase login token
  app/db.py         SQLAlchemy models
  tests/            pytest
```

Flow: upload -> text is extracted and the file discarded -> with your consent, redacted resume text and the JD go to Gemini, which returns schema-validated JSON (skills, keywords, feedback) -> the backend computes the score itself.

### How the score works

| Category | Weight | Measured as |
|---|---|---|
| Required skills | 40% | share of required skills found in the resume text |
| Keywords | 25% | share of JD keywords found |
| Preferred skills | 10% | share of nice-to-have skills found |
| Resume sections | 15% | email, education, experience, skills, projects/certifications |
| ATS readability | 10% | length, bullets, quantified results, dates, unusual characters |

If a JD yields no terms for a category, its weight is redistributed. The calculation is deterministic for a given set of terms; the terms themselves come from the model and can vary between runs.

## Development

```bash
# tests
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
pytest

# frontend with hot reload (backend must be running on port 8000)
cd frontend
npm install
npm run dev      # http://127.0.0.1:5173
npm run build    # type-check + rebuild dist/
```

## Limitations

- The score is an estimate. It does **not** predict what any real ATS or recruiter will do.
- Term matching is literal (with a few aliases such as JS/JavaScript), so synonyms can be missed.
- Scanned / image-only PDFs are rejected (no OCR). Multi-column PDFs may extract in the wrong order.
- Redaction covers emails and phone numbers only. Names, addresses and links are still sent to Gemini.
- Uploaded files are not stored, but each analysis stores the redacted resume text and JD so it can be revisited. Builder versions store what you type, including contact details. Delete from History or Settings.
- Locally (no Supabase variables set) it is single user with no login and binds to 127.0.0.1. For a public site, set up login: see `DEPLOYMENT.md`. Never expose the no-login mode to the internet.
- AI output can be wrong despite the no-fabrication instructions. Review it before use.
- PDF fonts (DejaVu) cover Latin, Greek and Cyrillic; scripts such as Tamil, Hindi or Chinese will not render correctly in the builder PDF.
- Learning resources in the roadmap are search links, not curated courses.
- There are no database migrations; tables are created if missing.
