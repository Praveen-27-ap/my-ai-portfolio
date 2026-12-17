# How to publish my-ai-portfolio to GitHub

You do not need to give your GitHub password, ID or token to anyone. You sign in yourself, on GitHub's own pages.

## Before you start (5 minutes)
1. Unzip the file. You will get a folder named `my-ai-portfolio`.
2. Open `README.md` and replace every `YOUR-GITHUB-USERNAME` with your real GitHub username.
3. Copy your ResumeMatch AI source code into `4-ai-mini-project/ResumeMatch-AI/` (no `.env` files or keys).
4. Add real screenshots to `4-ai-mini-project/screenshots/`.
5. Fill in the Result column in `4-ai-mini-project/testing.md` after you test.
6. Edit the status tick boxes in `project-description.md` and `features.md`.

## Option A: Upload in the browser (easiest, no installs)
1. Go to https://github.com and sign in (or create an account).
2. Click **+** (top right) → **New repository**.
3. Repository name: `my-ai-portfolio`. Choose **Public**. Do not tick "Add a README". Click **Create repository**.
4. Click **uploading an existing file**.
5. Open the unzipped `my-ai-portfolio` folder, select everything inside it, and drag it into the browser. Dragging the folders keeps the structure.
6. Wait for the upload to finish, write a message like "Add AI portfolio", and click **Commit changes**.
7. Open the repository page. Your link is `https://github.com/<your-username>/my-ai-portfolio`.

## Option B: Git and GitHub Desktop or the command line
1. Install Git from https://git-scm.com.
2. Create the empty repository on GitHub (steps 1 to 3 above).
3. In the unzipped folder, run:
```
cd my-ai-portfolio
git init
git add .
git commit -m "Add AI portfolio"
git branch -M main
git remote add origin https://github.com/<your-username>/my-ai-portfolio.git
git push -u origin main
```
4. When Git asks you to sign in, use the browser sign-in window that opens (Git Credential Manager) or GitHub Desktop's **Sign in** button. Never paste your password into chat or into a file.

## Final check
- The README shows the badges and links.
- Folders 1 to 5 are visible.
- No `.env` file or API key is in the repository.
- Copy the repository URL to submit.
