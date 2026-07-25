#!/bin/bash
# Configuração inicial da VPS 77.42.69.91
# Roda UMA VEZ via: ssh root@77.42.69.91 'bash -s' < vps-setup.sh

set -e

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  AutoCastro — Setup inicial da VPS"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Atualizar sistema
apt-get update -y && apt-get upgrade -y

# Instalar Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs

# Instalar PM2
npm install -g pm2

# Criar estrutura de diretórios
mkdir -p /var/www/autocastro/dist
mkdir -p /var/www/autocastro/backend

# PM2 iniciar no boot
pm2 startup systemd -u root --hp /root

echo ""
echo "✅ VPS pronta! Agora rode ./deploy.sh no seu computador."
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
