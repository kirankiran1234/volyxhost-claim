#!/usr/bin/env bash
set -euo pipefail
APP_DIR="/opt/volyxhost-claim"
cd "$APP_DIR"

echo "› Installing npm packages and building frontend..."
npm install --no-audit --no-fund
npm run build

NODE_BIN="$(command -v node)"
NODE_FLAGS="--no-warnings"
if ! "$NODE_BIN" -e "import('node:sqlite')" 2>/dev/null; then
  NODE_FLAGS="--experimental-sqlite --no-warnings"
fi

cat >/etc/systemd/system/volyxhost-claim.service <<UNIT
[Unit]
Description=VolyxHost Free Panel Client Dashboard (claim.volyxhost.com)
After=network.target

[Service]
Type=simple
WorkingDirectory=$APP_DIR
EnvironmentFile=-$APP_DIR/.env
Environment=NODE_ENV=production
Environment=HOST=127.0.0.1
Environment=PORT=3100
ExecStart=$NODE_BIN $NODE_FLAGS $APP_DIR/server/index.js
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
UNIT

systemctl daemon-reload
systemctl enable --now volyxhost-claim.service
systemctl restart volyxhost-claim.service
sleep 2
systemctl is-active volyxhost-claim.service
curl -fsS http://127.0.0.1:3100/api/public/overview | head -c 240
echo
