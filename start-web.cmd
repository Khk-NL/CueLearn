@echo off
setlocal EnableExtensions DisableDelayedExpansion
cd /d "%~dp0" || exit /b 1
if not exist "frontend\dist\index.html" (
    echo Build the web client first: yarn web:build
    exit /b 1
)
set "PB_PORT=%~1"
if not defined PB_PORT if exist ".local\web\port.txt" set /p PB_PORT=<".local\web\port.txt"
if not defined PB_PORT set "PB_PORT=8090"
set PB_PORT | findstr /r /x "PB_PORT=8[01][0-9][0-9]" >nul || exit /b 1
set "CUELEARN_POCKETBASE_URL=http://127.0.0.1:%PB_PORT%"
set "CUELEARN_PB_EVENTS=1"
echo Web: http://127.0.0.1:8012
echo PocketBase: %CUELEARN_POCKETBASE_URL%/_/
if exist ".venv\Scripts\python.exe" (
    ".venv\Scripts\python.exe" -m uvicorn backend.main:app --host 127.0.0.1 --port 8012
) else (
    uv run uvicorn backend.main:app --host 127.0.0.1 --port 8012
)
