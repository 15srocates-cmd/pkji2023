#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# Andalalin Studio — Skrip Deploy Otomatis VPS (Ubuntu/Debian)
# Target default:
#   - Direktori : /var/www/pkji2023
#   - Domain    : pkji.srocates.my.id
#   - Port lokal: 3023 (aman agar tidak bentrok dengan port 3000)
#
# Opsi:
#   SKIP_PROXY=1  -> jangan sentuh konfigurasi nginx/caddy (pakai bila domain
#                    sudah punya reverse proxy + TLS sendiri, mis. certbot).
# ==============================================================================

REPO_URL="${REPO_URL:-https://github.com/15srocates-cmd/pkji2023.git}"
APP_DIR="${APP_DIR:-/var/www/pkji2023}"
APP_NAME="${APP_NAME:-pkji2023}"
APP_PORT="${APP_PORT:-3023}"
DOMAIN="${DOMAIN:-pkji.srocates.my.id}"

echo "=== [1/4] Menyiapkan kode sumber di ${APP_DIR} ==="
mkdir -p "$(dirname "$APP_DIR")"
if [ -d "${APP_DIR}/.git" ]; then
  git -C "$APP_DIR" fetch origin main
  git -C "$APP_DIR" reset --hard origin/main
else
  git clone --branch main "$REPO_URL" "$APP_DIR"
fi

cd "$APP_DIR"

echo "=== [2/4] Mendeteksi runtime VPS (Node.js >= 20 + PM2 atau Docker) ==="
NODE_MAJOR=0
if command -v node >/dev/null 2>&1; then
  NODE_MAJOR="$(node -v | sed -E 's/^v([0-9]+).*/\1/')"
fi

DEPLOY_MODE="none"
if [ "$NODE_MAJOR" -ge 20 ]; then
  DEPLOY_MODE="pm2"
  echo "-> Terdeteksi Node.js v$(node -v | tr -d 'v'). Menggunakan mode Node + PM2."
  npm ci
  npm run build

  if ! command -v pm2 >/dev/null 2>&1; then
    echo "-> Menginstal PM2 secara global..."
    npm install -g pm2
  fi

  if pm2 describe "$APP_NAME" >/dev/null 2>&1; then
    pm2 delete "$APP_NAME"
  fi

  PORT="$APP_PORT" pm2 start npm --name "$APP_NAME" -- run start -- -p "$APP_PORT" -H 127.0.0.1
  pm2 save
elif command -v docker >/dev/null 2>&1; then
  DEPLOY_MODE="docker"
  echo "-> Node.js >= 20 tidak ditemukan, tetapi Docker tersedia. Menggunakan Docker Compose."
  if docker compose version >/dev/null 2>&1; then
    docker compose up -d --build
  elif command -v docker-compose >/dev/null 2>&1; then
    docker-compose up -d --build
  else
    echo "ERROR: Docker Compose tidak ditemukan."
    exit 1
  fi
else
  echo "ERROR: VPS belum memiliki Node.js >= 20 maupun Docker."
  echo "Install Node.js 22 terlebih dahulu dengan:"
  echo "  curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash - && sudo apt-get install -y nodejs"
  exit 1
fi

echo "=== [3/4] Menyiapkan Reverse Proxy untuk ${DOMAIN} -> 127.0.0.1:${APP_PORT} ==="
if [ "${SKIP_PROXY:-0}" = "1" ]; then
  echo "-> SKIP_PROXY=1: reverse proxy tidak diubah. Pastikan ${DOMAIN} sudah mengarah ke 127.0.0.1:${APP_PORT}."
elif command -v nginx >/dev/null 2>&1 && [ -d /etc/nginx/sites-available ]; then
  NGINX_CONF="/etc/nginx/sites-available/${APP_NAME}"
  cat > "$NGINX_CONF" <<EOF
server {
    listen 80;
    listen [::]:80;
    server_name ${DOMAIN};

    location / {
        proxy_pass http://127.0.0.1:${APP_PORT};
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
    }
}
EOF
  ln -sf "$NGINX_CONF" "/etc/nginx/sites-enabled/${APP_NAME}"
  nginx -t && systemctl reload nginx
  echo "-> Nginx aktif untuk http://${DOMAIN}"
  if command -v certbot >/dev/null 2>&1; then
    echo "-> Tip HTTPS gratis: jalankan 'sudo certbot --nginx -d ${DOMAIN}'"
  fi
elif command -v caddy >/dev/null 2>&1 && [ -f /etc/caddy/Caddyfile ]; then
  if ! grep -q "${DOMAIN}" /etc/caddy/Caddyfile; then
    cat >> /etc/caddy/Caddyfile <<EOF

${DOMAIN} {
    reverse_proxy 127.0.0.1:${APP_PORT}
}
EOF
    systemctl reload caddy
  fi
  echo "-> Caddy aktif untuk https://${DOMAIN}"
else
  echo "-> Nginx/Caddy standar tidak terdeteksi (kemungkinan VPS memakai Traefik/Coolify/panel lain)."
  echo "   Aplikasi berjalan di http://127.0.0.1:${APP_PORT}. Arahkan reverse proxy Anda untuk ${DOMAIN} ke port ${APP_PORT}."
fi

echo "=== [4/4] Verifikasi respons lokal ==="
sleep 2
if curl -fsS "http://127.0.0.1:${APP_PORT}/" >/dev/null; then
  echo "SUKSES! Andalalin Studio berjalan (${DEPLOY_MODE}) di 127.0.0.1:${APP_PORT}."
  echo "Coba buka: http://${DOMAIN}"
else
  echo "PERINGATAN: Aplikasi belum merespons di port ${APP_PORT}. Cek log dengan:"
  if [ "$DEPLOY_MODE" = "pm2" ]; then
    echo "  pm2 logs ${APP_NAME}"
  else
    echo "  docker logs ${APP_NAME}"
  fi
fi
