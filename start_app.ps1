$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
Write-Host "Starting Smart Energy Consumption Prediction Backend (port 8000)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$Root\backend'; .\venv\Scripts\python.exe manage.py runserver 8000"

Write-Host "Starting Smart Energy Consumption Prediction Frontend (port 5173)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$Root\frontend'; npm run dev"

Write-Host "Platform launching! Open http://localhost:5173 in your browser." -ForegroundColor Cyan
