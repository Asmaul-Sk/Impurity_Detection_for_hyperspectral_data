@echo off
echo ============================================
echo   Impurity Detection — ML Service Starter
echo ============================================
echo.

:: Use virtual environment if it exists, else system python
if exist ".venv\Scripts\python.exe" (
    set PYTHON=".venv\Scripts\python.exe"
    echo [INFO] Using virtual environment (.venv)
) else (
    :: Check if system Python is available
    python --version >nul 2>&1
    if %ERRORLEVEL% neq 0 (
        echo [ERROR] Python not found. Please install Python 3.8+ and add it to PATH.
        pause
        exit /b 1
    )
    set PYTHON=python
    echo [INFO] Using system Python
)

echo.
echo [1/2] Installing / checking required packages...
%PYTHON% -m pip install -r requirements.txt --quiet

echo.
echo [2/2] Starting ML service on http://localhost:5001
echo        Press Ctrl+C to stop.
echo.
%PYTHON% app.py
pause
