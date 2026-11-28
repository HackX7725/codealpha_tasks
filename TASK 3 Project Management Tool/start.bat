@echo off
echo Starting Taskmanly Backend and Frontend...

start "Taskmanly Backend (Port 5000)" cmd /k "cd server && npm run dev"
timeout /t 2 /nobreak >nul
start "Taskmanly Frontend (Port 3000)" cmd /k "cd client && npm run dev"

echo.
echo ====================================================
echo Taskmanly is starting!
echo Frontend: http://localhost:3000
echo Backend API: http://localhost:5000
echo ====================================================

