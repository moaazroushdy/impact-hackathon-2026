#!/usr/bin/env bash
# QIMA one-command run: creates venv, installs deps, trains if needed, serves.
set -euo pipefail
cd "$(dirname "$0")"
if [ ! -x .venv/bin/python ]; then python3 -m venv .venv; fi
.venv/bin/pip install -q -r requirements.txt
if [ ! -f artifacts/model.pkl ]; then .venv/bin/python -m backend.train --trials 60; fi
echo "QIMA running at http://127.0.0.1:${PORT:-8000}  (API docs: /docs)"
exec .venv/bin/python -m uvicorn backend.main:app --host 127.0.0.1 --port "${PORT:-8000}"
