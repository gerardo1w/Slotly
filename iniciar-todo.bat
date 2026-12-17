@echo off
echo ==============================================
echo  Iniciando Slotly Localmente (Backend + Frontend)
echo ==============================================
echo 1. Abriendo ventana para Backend...
start "Slotly Backend (8080)" cmd /k "%~dp0iniciar-backend.bat"
timeout /t 5 /nobreak >nul
echo 2. Abriendo ventana para Frontend...
start "Slotly Frontend (4200)" cmd /k "%~dp0iniciar-frontend.bat"
echo.
echo ==============================================
echo  Ambos servicios se estan ejecutando:
echo   - Backend:  http://localhost:8080
echo   - Swagger:  http://localhost:8080/docs
echo   - Frontend: http://localhost:4200
echo ==============================================
