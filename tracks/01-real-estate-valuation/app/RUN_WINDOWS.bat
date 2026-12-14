@echo off
setlocal EnableExtensions
title QIMA - Real Estate Valuation
cd /d "%~dp0"
echo ============================================
echo   QIMA - Smart Real Estate Valuation
echo   Backend + Frontend + AI (OR-Tools/Optuna)
echo ============================================
echo.

rem --- 1) Find Python 3.10+ (py launcher first, then python) ---
set "PY="
py -3 --version >nul 2>&1 && set "PY=py -3"
if not defined PY (
  python --version >nul 2>&1 && set "PY=python"
)
if not defined PY (
  echo [ERROR] Python was not found on this laptop.
  echo Install Python 3.11+ from https://www.python.org/downloads/
  echo IMPORTANT: tick "Add python.exe to PATH" during installation,
  echo then double-click this file again.
  pause
  exit /b 1
)
for /f "tokens=2" %%v in ('%PY% --version 2^>^&1') do set "PYVER=%%v"
echo [OK] Python %PYVER% found.

rem --- 2) Create virtual environment if missing ---
if not exist ".venv\Scripts\python.exe" (
  echo [..] Creating virtual environment .venv ...
  %PY% -m venv .venv
  if errorlevel 1 (
    echo [ERROR] Could not create the virtual environment.
    pause
    exit /b 1
  )
)
set "VPY=.venv\Scripts\python.exe"
echo [OK] Virtual environment ready.

rem --- 3) Install / update dependencies ---
echo [..] Installing dependencies (first run may take a few minutes)...
"%VPY%" -m pip install --upgrade pip -q
"%VPY%" -m pip install -q -r requirements.txt
if errorlevel 1 (
  echo [ERROR] Dependency installation failed. Check your internet connection.
  pause
  exit /b 1
)
echo [OK] Dependencies installed.

rem --- 4) Train the model only if it is missing ---
if not exist "artifacts\model.pkl" (
  echo [..] Training model with Optuna (one time, a few minutes)...
  "%VPY%" -m backend.train --trials 60
  if errorlevel 1 (
    echo [ERROR] Model training failed.
    pause
    exit /b 1
  )
)
echo [OK] Model ready.

rem --- 5) Start server and open the browser ---
if not defined PORT set "PORT=8000"
echo.
echo ============================================
echo   QIMA is starting: http://127.0.0.1:%PORT%
echo   API docs:         http://127.0.0.1:%PORT%/docs
echo   Keep this window open. Press Ctrl+C to stop.
echo ============================================
start "" /min cmd /c "timeout /t 6 /nobreak >nul && start http://127.0.0.1:%PORT%"
"%VPY%" -m uvicorn backend.main:app --host 127.0.0.1 --port %PORT%
echo.
echo QIMA stopped.
pause
endlocal
