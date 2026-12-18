#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
PY=${PYTHON:-python3}
command -v "$PY" >/dev/null || { echo "Python 3.10+ is required: https://www.python.org/downloads/"; exit 1; }
"$PY" -c 'import sys; sys.exit(sys.version_info < (3, 10))' || { echo "Python 3.10 or newer is required."; exit 1; }
[ -f .env ] || cp .env.example .env
[ -x backend/.venv/bin/python ] || "$PY" -m venv backend/.venv
if [ ! -f backend/.venv/.installed ] || [ backend/requirements.txt -nt backend/.venv/.installed ]; then
  echo "Installing Python packages (first run only)..."
  backend/.venv/bin/python -m pip install -q -r backend/requirements.txt
  touch backend/.venv/.installed
fi
echo "ResumeMatch AI is starting at http://127.0.0.1:${PORT:-8000}  (Ctrl+C to stop)"
exec backend/.venv/bin/python -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port "${PORT:-8000}"
