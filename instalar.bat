@echo off
echo ============================================
echo  AutoCastro - Instalacao de dependencias
echo ============================================
echo.

echo [1/2] Instalando dependencias do FRONTEND...
cd /d %~dp0
npm install --legacy-peer-deps
if %ERRORLEVEL% neq 0 (
  echo ERRO ao instalar frontend. Tentando com --force...
  npm install --force
)

echo.
echo [2/2] Instalando dependencias do BACKEND...
cd /d %~dp0backend
npm install --legacy-peer-deps
if %ERRORLEVEL% neq 0 (
  echo ERRO ao instalar backend. Tentando com --force...
  npm install --force
)

echo.
echo ============================================
echo  Instalacao concluida!
echo  
echo  Para iniciar o sistema:
echo    1. Backend:  cd backend ^&^& npm run dev
echo    2. Frontend: npm run dev (pasta raiz)
echo    3. Migrar banco: cd backend ^&^& npm run db:migrate
echo ============================================
pause
