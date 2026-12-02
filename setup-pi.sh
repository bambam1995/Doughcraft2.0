#!/bin/bash
set -e

echo "================================================="
echo "   Setting up DoughCraft (Personal Chef) on Pi 5"
echo "================================================="

export PATH="/home/bambam/.nvm/versions/node/v20.20.2/bin:$PATH"
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"

APP_DIR="/home/bambam/personal-chef"
mkdir -p "$APP_DIR"
cd "$APP_DIR"

echo "1. Installing production dependencies..."
npm install --production --silent

echo "2. Ensuring PM2 is managing the app (Port 8080)..."
pm2 delete "personal-chef" 2>/dev/null || true
pm2 start server.js --name "personal-chef"
pm2 save

echo ""
echo "================================================="
echo "   🍞 DoughCraft (Personal Chef) is LIVE on Pi 5!"
echo "   Port:      8080"
echo "   Local:     http://localhost:8080"
echo "   LAN/VPN:   http://<your-pi-ip>:8080"
echo "================================================="
pm2 list
