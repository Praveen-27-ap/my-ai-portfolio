@echo off
setlocal
cd /d "%~dp0"
where python >nul 2>nul || (echo Python 3.10+ is required: https://www.python.org/downloads/ ^(tick "Add python.exe to PATH"^) & pause & exit /b 1)
if not exist .env copy .env.example .env >nul
if not exist backend\.venv\Scripts\python.exe python -m venv backend\.venv || (echo Could not create the virtual environment. & pause & exit /b 1)
if not exist backend\.venv\.installed (
  echo Installing Python packages, first run only...
  backend\.venv\Scripts\python.exe -m pip install -q -r backend\requirements.txt || (echo Package installation failed. & pause & exit /b 1)
  type nul > backend\.venv\.installed
)
echo ResumeMatch AI is starting at http://127.0.0.1:8000  - press Ctrl+C to stop
start "" http://127.0.0.1:8000
backend\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000
pause
