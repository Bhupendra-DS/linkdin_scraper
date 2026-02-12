@echo off
REM Batch script to start backend with virtual environment

REM Ensure UTF-8 encoding to avoid Unicode console errors on Windows
chcp 65001 >nul
set PYTHONIOENCODING=utf-8

echo Starting LinkedIn Scraper Backend...

REM Activate virtual environment if it exists
if exist "..\.venv\Scripts\activate.bat" (
    echo Activating virtual environment...
    call ..\.venv\Scripts\activate.bat
    echo Virtual environment activated.
    REM Use the venv's Python explicitly
    set PYTHON_PATH=..\.venv\Scripts\python.exe
) else (
    echo No virtual environment found. Using system Python.
    set PYTHON_PATH=python
)

REM Check if fastapi is installed using the correct Python
%PYTHON_PATH% -c "import fastapi" 2>nul
if errorlevel 1 (
    echo FastAPI not found. Installing dependencies...
    %PYTHON_PATH% -m pip install -r requirements.txt
    %PYTHON_PATH% -m playwright install chromium
    echo.
    echo Dependencies installed. Please run this script again.
    pause
    exit /b
)

REM Start the server
echo.
echo Starting FastAPI server on http://localhost:8000
echo Press Ctrl+C to stop the server
echo.
%PYTHON_PATH% main.py

pause

