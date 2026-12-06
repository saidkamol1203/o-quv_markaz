@echo off
title O'quv Markaz
cd /d "%~dp0"
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo Node.js o'rnatilmagan: https://nodejs.org/ dan o'rnating.
    pause
    exit /b 1
)
if not exist ".env" (
    copy ".env.example" ".env" >nul
    echo .env fayli yaratildi. Unga BOT_TOKEN va ADMIN_CHAT_ID ni yozing.
)
if not exist "node_modules" call npm install
start "" http://localhost:5000
npm start
pause
