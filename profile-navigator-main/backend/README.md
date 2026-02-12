# Backend Setup Instructions

## Quick Start

### Option 1: Use the Batch Script (Windows)
```powershell
cd profile-navigator-main\backend
.\start.bat
```

### Option 2: Use PowerShell Script
```powershell
cd profile-navigator-main\backend
.\start.ps1
```

### Option 3: Manual Setup

1. **Activate Virtual Environment:**
   ```powershell
   cd ..
   .venv\Scripts\Activate.ps1
   cd profile-navigator-main\backend
   ```

2. **Install Dependencies:**
   ```powershell
   pip install -r requirements.txt
   playwright install chromium
   ```

3. **Start Server:**
   ```powershell
   python main.py
   ```

## Troubleshooting

### Issue: "ModuleNotFoundError: No module named 'fastapi'"

**Solution:** The packages are installed globally but not in your virtual environment.

1. Make sure you activate the venv:
   ```powershell
   cd ..
   .venv\Scripts\Activate.ps1
   cd profile-navigator-main\backend
   ```

2. Install packages in the venv:
   ```powershell
   pip install -r requirements.txt
   ```

3. Verify installation:
   ```powershell
   python -c "import fastapi; print('FastAPI installed!')"
   ```

### Issue: "Playwright browser not found"

**Solution:** Install Playwright browsers:
```powershell
playwright install chromium
```

### Issue: Port 8000 already in use

**Solution:** Change the port in `main.py`:
```python
uvicorn.run(app, host="0.0.0.0", port=8001, log_level="info")
```

## API Endpoints

- `GET /` - Health check
- `POST /api/upload` - Upload Excel file
- `WebSocket /ws/scrape` - Real-time scraping progress
- `GET /api/download/{filename}` - Download results CSV

## Testing the Backend

1. Start the server
2. Open http://localhost:8000 in your browser
3. You should see: `{"status":"ok","message":"LinkedIn Scraper API is running"}`


















