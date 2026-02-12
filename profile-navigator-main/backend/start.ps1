# PowerShell script to start backend with virtual environment
Write-Host "Starting LinkedIn Scraper Backend..." -ForegroundColor Green

# Check if venv exists
$venvPath = "..\.venv\Scripts\Activate.ps1"
if (Test-Path $venvPath) {
    Write-Host "Activating virtual environment..." -ForegroundColor Yellow
    & $venvPath
    
    # Use venv Python
    $pythonPath = "..\.venv\Scripts\python.exe"
    $pipPath = "..\.venv\Scripts\pip.exe"
} else {
    Write-Host "No virtual environment found. Using system Python." -ForegroundColor Yellow
    $pythonPath = "python"
    $pipPath = "pip"
}

# Check if fastapi is installed
Write-Host "Checking for FastAPI..." -ForegroundColor Yellow
$checkResult = & $pythonPath -c "import fastapi" 2>&1

if ($LASTEXITCODE -ne 0) {
    Write-Host "FastAPI not found. Installing dependencies..." -ForegroundColor Yellow
    & $pipPath install -r requirements.txt
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Failed to install dependencies!" -ForegroundColor Red
        pause
        exit 1
    }
    
    Write-Host "Installing Playwright browsers..." -ForegroundColor Yellow
    & $pythonPath -m playwright install chromium
    
    Write-Host "Dependencies installed. Please run this script again." -ForegroundColor Green
    pause
    exit 0
}

# Start the server
Write-Host ""
Write-Host "Starting FastAPI server on http://localhost:8000" -ForegroundColor Cyan
Write-Host "Press Ctrl+C to stop the server" -ForegroundColor Gray
Write-Host ""
& $pythonPath main.py


















