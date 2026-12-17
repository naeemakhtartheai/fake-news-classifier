@echo off
REM One-click launch of the NewsLens web app (needs Node.js 18+ from https://nodejs.org)
cd /d "%~dp0frontendd"
where npm >nul 2>nul || (echo Node.js is needed. Install it from https://nodejs.org and run this again. & pause & exit /b 1)
if not exist node_modules (call npm ci || (echo. & echo Installation failed. See the messages above. & pause & exit /b 1))
call npm start
