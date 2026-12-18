@echo off
setlocal EnableExtensions DisableDelayedExpansion
cd /d "%~dp0" || exit /b 1

set "PB_EXE="
if exist "%~dp0pocketbase.exe" set "PB_EXE=%~dp0pocketbase.exe"
if not defined PB_EXE if exist "%~dp0.local\pocketbase\pocketbase.exe" set "PB_EXE=%~dp0.local\pocketbase\pocketbase.exe"
if not defined PB_EXE for /f "delims=" %%F in ('where pocketbase.exe 2^>nul') do if not defined PB_EXE set "PB_EXE=%%F"
if not defined PB_EXE (
    echo PocketBase executable not found.
    echo Put pocketbase.exe in the project root, .local\pocketbase, or PATH.
    exit /b 1
)

set "PB_PORT="
for /f "delims=" %%P in ('powershell -NoProfile -NonInteractive -Command "foreach ($p in 8090..8190) { try { $listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, $p); $listener.Start(); $listener.Stop(); Write-Output $p; break } catch {} }"') do if not defined PB_PORT set "PB_PORT=%%P"
if not defined PB_PORT (
    echo No free local port found from 8090 through 8190.
    exit /b 1
)

if /i "%~1"=="web" (
    if not exist ".local\web" mkdir ".local\web" || exit /b 1
    if exist ".local\web\port.txt" goto web_existing
    >".local\web\port.txt" echo %PB_PORT%
    goto web_start
)
goto desktop

:web_existing
set /p PB_PORT=<".local\web\port.txt"
:web_start
    set PB_PORT | findstr /r /x "PB_PORT=8[01][0-9][0-9]" >nul || exit /b 1
    echo PocketBase admin: http://127.0.0.1:%PB_PORT%/_/
    echo Start the web app in another terminal: start-web.cmd %PB_PORT%
    "%PB_EXE%" serve --http="127.0.0.1:%PB_PORT%" --dir ".local\web\pb_data" --migrationsDir "backend\pb_migrations"
    exit /b %ERRORLEVEL%

:desktop
echo PocketBase URL: http://127.0.0.1:%PB_PORT%
echo Set this URL in CueLearn's learning page if the port is not 8090.
"%PB_EXE%" serve --http="127.0.0.1:%PB_PORT%" --dir "pb_data" --migrationsDir "pb_migrations"
exit /b %ERRORLEVEL%
