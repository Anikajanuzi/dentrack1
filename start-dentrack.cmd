@echo off
title DENTRACK
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Download the LTS version from https://nodejs.org , install it, then double-click this file again.
  pause
  exit /b 1
)
if not exist node_modules (
  echo Installing DENTRACK for the first time. This takes a minute or two...
  call npm install
  if errorlevel 1 ( echo Installation failed. & pause & exit /b 1 )
)
echo Starting DENTRACK. Your browser opens at http://localhost:3000 when it is ready.
echo Keep this window open while you use DENTRACK. Close it to stop.
start "" /min cmd /c "timeout /t 30 /nobreak >nul & start http://localhost:3000"
call npm run dev
pause
