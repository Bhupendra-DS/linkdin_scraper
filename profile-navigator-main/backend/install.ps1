# PowerShell script to install backend dependencies
Write-Host "Installing backend dependencies..." -ForegroundColor Green

# Activate virtual environment if it exists
if (Test-Path "..\.venv\Scripts\Activate.ps1") {
    Write-Host "Activating virtual environment..." -ForegroundColor Yellow
    & "..\.venv\Scripts\Activate.ps1"
}

# Install requirements
Write-Host "Installing Python packages..." -ForegroundColor Yellow
python -m pip install --upgrade pip
python -m pip install -r requirements.txt

Write-Host "Installing Playwright browsers..." -ForegroundColor Yellow
playwright install chromium

Write-Host "Backend setup complete!" -ForegroundColor Green
Write-Host "Run 'python main.py' to start the server" -ForegroundColor Cyan


















