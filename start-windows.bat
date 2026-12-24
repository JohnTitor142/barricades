@echo off
cd /d "%~dp0"
call npm install --no-audit --no-fund || (pause & exit /b 1)
start "" http://localhost:5180
call npm run dev
