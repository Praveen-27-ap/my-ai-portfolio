# Deploying ResumeMatch AI with login (free tier)

**The big picture** (what each service does):
- **Supabase** = the database *and* the login system (it stores passwords safely, so your code never sees them).
- **Render** = runs the Python backend (FastAPI). It checks every request is from a logged-in user.
- **Vercel** = serves the React website people open in their browser.

Do the steps in order; each one gives you a value the next one needs.
**Golden rule:** secrets go only into the Render/Vercel/Supabase dashboards, never into GitHub or a chat.

## What changed for login (summary)
| Where | Change |
|---|---|
| Backend `app/auth.py` (new) | Reads the login token the browser sends and asks Supabase "who is this?". No token or a bad token = `401`. |
| Backend `main.py`, `db.py` | Every route now needs login (except `/api/status`). Every row has a `user_id`, and every query filters on it. Someone else's data looks like "not found". Old databases are upgraded automatically. |
| Frontend `Login.tsx`, `auth.tsx` (new) | Sign up / log in page, protected `/app/*` pages, sign-out button. |
| Frontend `api.ts` | Adds the login token to every API call. |
| `supabase/rls.sql` (new) | Row Level Security: the database itself only shows each user their own rows. |
| Local use | Unchanged: without the Supabase variables the app runs with no login, as before. |

## Step 0: Put the code on GitHub
Copy these files into `4-ai-mini-project/ResumeMatch-AI/` in your repo, then commit and push.
Run `git status` first and make sure `.env` is **not** listed.

## Step 1: Supabase project
1. At supabase.com open your project.
2. **Database connection string:** click **Connect** > **Session pooler**. Copy the string
   (`postgresql://postgres.xxxx:[YOUR-PASSWORD]@aws-0-REGION.pooler.supabase.com:5432/postgres`) and replace `[YOUR-PASSWORD]`
   with your database password (URL-encode symbols: `@` becomes `%40`). Use the *pooler* string because Render's free tier cannot use the direct one.
   This is `DATABASE_URL` (**secret**).
3. **Login keys:** **Project Settings > API** (or "API Keys"). Copy the **Project URL** (`https://xxxx.supabase.co`)
   and the **anon / publishable** key. These two are public values and are safe in the browser.
   Do **not** use the `service_role` / "secret" key anywhere in this project.
4. **Authentication > Sign In / Providers**: make sure *Email* is on. Set the minimum password length to **8**.
5. **Email confirmation** (Authentication > Sign In / Providers > Email > "Confirm email"):
   - ON (default): new users must click a link in an email. Supabase's built-in email sender is limited to a few emails per hour, so for a live demo to faculty it may stop working.
   - OFF: users get in immediately after signing up. **Recommended for a college demo.**
6. Come back to **Authentication > URL Configuration** in Step 5 once you have your Vercel URL.

## Step 2: Render (backend)
1. render.com > **New +** > **Web Service** > connect your GitHub repo.
2. Settings:
   - Root Directory: `4-ai-mini-project/ResumeMatch-AI/backend`
   - Build Command: `pip install -r requirements.txt`
   - Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT --proxy-headers --forwarded-allow-ips='*'`
   - Instance type: **Free** · Health Check Path: `/api/status`
3. Environment variables:
   | Name | Value |
   |---|---|
   | `PYTHON_VERSION` | `3.12.8` |
   | `DATABASE_URL` | Supabase pooler string (Step 1.2) |
   | `SUPABASE_URL` | Project URL (Step 1.3) |
   | `SUPABASE_ANON_KEY` | anon / publishable key (Step 1.3) |
   | `REQUIRE_AUTH` | `true` (the server refuses to start if login is not configured, so you can never run public without it) |
   | `GEMINI_API_KEY` | your key from aistudio.google.com/apikey |
   | `GEMINI_MODEL` | a model your key can use (check AI Studio) |
   | `ALLOWED_HOSTS` | `*.onrender.com,localhost,127.0.0.1` |
   | `CORS_ORIGINS` | leave empty for now (Step 4) |
4. Deploy. Open `https://YOUR-SERVICE.onrender.com/api/status`. Expect `{"demo":false,"model":"...","auth":true}`.
   - `"auth":false` is impossible with `REQUIRE_AUTH=true` (it would fail to start; check the Logs tab).
   - `"demo":true` means the Gemini key was not picked up.
5. Also test `https://YOUR-SERVICE.onrender.com/api/analyses`: it must answer **401** ("Please log in"), not data.

## Step 3: Row Level Security in Supabase
The backend has now created the tables. In Supabase open **SQL Editor** > **New query**, paste all of `supabase/rls.sql`, click **Run**.
The last query should list four tables with `rowsecurity = true`.
(The backend also switches RLS on by itself at each start, so the tables are never left open; the SQL file adds the per-user policies.)

## Step 4: Vercel (frontend)
1. vercel.com > **Add New** > **Project** > import the same repo.
2. Root Directory: `4-ai-mini-project/ResumeMatch-AI/frontend` · Framework: **Vite**.
3. Environment variables (these become part of the public website, so only public values):
   | Name | Value |
   |---|---|
   | `VITE_API_URL` | your Render URL, no trailing slash |
   | `VITE_SUPABASE_URL` | Supabase Project URL |
   | `VITE_SUPABASE_ANON_KEY` | anon / publishable key |
4. Deploy and copy your Vercel URL.
   Changing a `VITE_` variable later needs a **Redeploy** on Vercel, because they are baked in at build time.

## Step 5: Connect everything
1. **Render > Environment:** set `CORS_ORIGINS` to your Vercel URL (e.g. `https://resumematch-ai.vercel.app`; no trailing slash). It redeploys.
2. **Supabase > Authentication > URL Configuration:** set **Site URL** to your Vercel URL and add `https://YOUR-VERCEL-URL/**` under **Redirect URLs**
   (needed for the email confirmation link).

## Step 6: Test checklist
Open the Vercel URL (the first request may take up to a minute while Render wakes up) and check:
1. Visiting `/app/dashboard` while logged out sends you to the login page.
2. Sign up with email + password (8+ characters). You land on the dashboard and see your email in the sidebar.
3. Upload a resume, paste a job description, run the analysis, then open Improvements.
4. Sign out, then sign up as a **second** user: History must be empty, and you must not be able to open the first user's results.
5. Log back in as the first user: your analysis is still there.
6. Supabase > Table Editor > `analyses`: rows have different `user_id` values.

## How the security works (and its honest limits)
- Passwords are handled only by Supabase Auth (hashed there). This app never receives or stores them.
- The API requires a valid login token on every data/AI route and filters every query by the logged-in user's id.
  A user asking for someone else's record gets "not found".
- RLS blocks direct access to your tables through Supabase's public REST API.
  **Limit:** the Render backend connects as the database owner, which bypasses RLS by design, so the backend's own
  `user_id` filtering is the main protection for requests made through the app, and RLS is the second layer for everything else.
- Local-only data from before login (user `local`) is not visible to logged-in users.
- Not included: password reset page, account deletion (users can delete their data in Settings, but the login stays),
  and rate limiting (anyone with an account can use your Gemini quota; free-tier limits cap the damage).

## Troubleshooting
| Symptom | Likely cause |
|---|---|
| Login page says "Could not reach the login service" | Wrong `VITE_SUPABASE_URL`, or you did not redeploy Vercel after setting it. |
| After login every page says "Your session has expired" | Render's `SUPABASE_URL` / `SUPABASE_ANON_KEY` differ from the ones in Vercel (must be the same project). |
| Browser console shows a CORS error | `CORS_ORIGINS` on Render is missing/wrong (no trailing slash, exact Vercel URL). |
| Render says "Invalid host header" (400) | `ALLOWED_HOSTS` is missing `*.onrender.com`. |
| Sign-up works but no email arrives | Supabase's built-in email limit; turn "Confirm email" off for the demo (Step 1.5). |
| First load is very slow | Render free tier was asleep (30-60 s). Open the site once before a demo. |
| Supabase project paused | Free projects pause after about a week idle; click Restore in the dashboard. |
