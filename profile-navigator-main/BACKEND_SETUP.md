# Backend Setup Guide

## Issue: ModuleNotFoundError for 'fastapi'

The error occurs because packages are installed globally but Python is trying to use the virtual environment.

## Solution 1: Use Virtual Environment (Recommended)

1. **Activate your virtual environment:**
   ```powershell
   # If venv is in parent directory
   cd ..
   .venv\Scripts\Activate.ps1
   cd profile-navigator-main\backend
   ```

2. **Install packages in venv:**
   ```powershell
   pip install -r requirements.txt
   playwright install chromium
   ```

3. **Run the server:**
   ```powershell
   python main.py
   ```

## Solution 2: Install Globally (Quick Fix)

If you don't want to use venv, install packages globally:

```powershell
cd profile-navigator-main\backend
python -m pip install fastapi uvicorn[standard] playwright pandas openpyxl PyPDF2 requests python-multipart websockets
playwright install chromium
python main.py
```

## Solution 3: Use the Batch Script

I've created `backend/start.bat` which will:
- Auto-detect and activate venv
- Install missing packages
- Start the server

Just run:
```powershell
cd profile-navigator-main\backend
.\start.bat
```

## Verify Installation

Check if fastapi is installed:
```powershell
python -c "import fastapi; print('FastAPI installed!')"
```

If you see "FastAPI installed!", you're good to go!


















