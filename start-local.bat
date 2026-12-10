@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 22 or newer is needed. Install Node.js, then run this again.
  pause
  exit /b 1
)
node server.mjs
pause
