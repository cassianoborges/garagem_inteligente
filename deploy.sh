#!/bin/bash
# Deploy AutoCastro → VPS 77.42.69.91
# Uso: ./deploy.sh
# Pré-requisito: chave SSH configurada para root@77.42.69.91

set -e

VPS="root@77.42.69.91"
APP_DIR="/var/www/autocastro"

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  AutoCastro — Deploy para VPS"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# 1. Build frontend
echo ""
echo "▶ [1/4] Build do frontend..."
npm run build

# 2. Build backend
echo ""
echo "▶ [2/4] Build do backend..."
cd backend
npm run build
cd ..

# 3. Enviar arquivos
echo ""
echo "▶ [3/4] Enviando arquivos..."
rsync -az --delete dist/ $VPS:$APP_DIR/dist/

rsync -az --delete \
  --exclude node_modules \
  --exclude src \
  --exclude '*.ts' \
  backend/dist/ $VPS:$APP_DIR/backend/dist/

rsync -az \
  backend/package.json \
  backend/ecosystem.config.js \
  backend/.env.production \
  $VPS:$APP_DIR/backend/

# 4. Reiniciar backend na VPS
echo ""
echo "▶ [4/4] Reiniciando backend..."
ssh $VPS bash << 'REMOTE'
  set -e
  cd /var/www/autocastro/backend

  npm install --omit=dev --silent
  cp .env.production .env

  if pm2 list | grep -q "autocastro-api"; then
    pm2 restart autocastro-api --update-env
  else
    pm2 start ecosystem.config.js --env production
    pm2 save
  fi

  echo "✅ Backend rodando na porta 3005"
REMOTE

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  ✅ Deploy concluído!"
echo "  Backend: http://77.42.69.91:3005"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
