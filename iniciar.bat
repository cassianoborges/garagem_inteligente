@echo off
echo Iniciando backend (porta 3000)...
start "Backend" cmd /k "cd /d %~dp0backend && npm run dev"
timeout /t 3 /nobreak > nul
echo Iniciando frontend (porta 5173)...
start "Frontend" cmd /k "cd /d %~dp0 && npm run dev"
echo.
echo Aberto! Acesse: http://localhost:5173
