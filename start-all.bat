@echo off
title Impurity Detection - Start All Services

echo.
echo ==========================================
echo     IMPURITY DETECTION PROJECT
echo ==========================================
echo.

echo [1/3] Starting Python ML Service...
start "Python ML Service" cmd /k "cd /d %~dp0ml-service && python app.py"

timeout /t 2 /nobreak >nul

if exist "%~dp0server\package.json" (
    echo [2/3] Starting Node.js Backend...
    start "Node Backend" cmd /k "cd /d %~dp0server && npm run dev"
) else if exist "%~dp0backend\package.json" (
    echo [2/3] Starting Node.js Backend...
    start "Node Backend" cmd /k "cd /d %~dp0backend && npm run dev"
) else (
    echo [2/3] Node.js Backend folder not found.
    echo Please start your backend separately.
)

if exist "%~dp0client\package.json" (
    echo [3/3] Starting React Frontend...
    start "React Frontend" cmd /k "cd /d %~dp0client && npm run dev"
) else if exist "%~dp0frontend\package.json" (
    echo [3/3] Starting React Frontend...
    start "React Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"
) else if exist "%~dp0package.json" (
    echo [3/3] Starting React Frontend...
    start "React Frontend" cmd /k "cd /d %~dp0 && npm run dev"
) else (
    echo [3/3] Frontend folder not found.
    echo Please start your frontend separately.
)

echo.
echo All available services have been started.
echo Keep the opened command windows running.
echo.
pause
