#!/usr/bin/env bash
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$APP_DIR"

if [ ! -f .env.vps ]; then
  SECRET=$(openssl rand -hex 32)
  DB_PASS=$(openssl rand -hex 20)
  cat > .env.vps <<EOF
POSTGRES_USER=godekan
POSTGRES_PASSWORD=${DB_PASS}
POSTGRES_DB=godekan
PAYLOAD_SECRET=${SECRET}
PAYLOAD_DB_PUSH=true
GODEKAN_PORT=3100
NEXT_PUBLIC_SERVER_URL=https://godekandag.ru
EOF
  echo "Created .env.vps with generated secrets."
fi

docker compose -f docker-compose.vps.yml --env-file .env.vps up -d --build

echo "Waiting for http://127.0.0.1:3100/api/health ..."
for i in $(seq 1 30); do
  if curl -fsS http://127.0.0.1:3100/api/health >/dev/null 2>&1; then
    echo "Godekan web container is healthy."
    break
  fi
  sleep 2
done

if command -v nginx >/dev/null 2>&1 && [ -d /etc/nginx/sites-available ]; then
  cp deploy/nginx-godekandag.conf /etc/nginx/sites-available/godekandag.ru
  ln -sf /etc/nginx/sites-available/godekandag.ru /etc/nginx/sites-enabled/godekandag.ru
  nginx -t && systemctl reload nginx
  echo "Nginx configured for godekandag.ru -> 127.0.0.1:3100"
  if command -v certbot >/dev/null 2>&1; then
    echo "Run to issue HTTPS cert once DNS propagates:"
    echo "  certbot --nginx -d godekandag.ru -d www.godekandag.ru"
  fi
elif command -v caddy >/dev/null 2>&1 && [ -f /etc/caddy/Caddyfile ]; then
  if ! grep -q "godekandag.ru" /etc/caddy/Caddyfile; then
    printf "\n" >> /etc/caddy/Caddyfile
    cat deploy/caddy-godekandag.caddy >> /etc/caddy/Caddyfile
  fi
  systemctl reload caddy || caddy reload --config /etc/caddy/Caddyfile
  echo "Caddy configured for godekandag.ru -> 127.0.0.1:3100"
else
  echo "No system nginx/caddy found. Proxy godekandag.ru -> 127.0.0.1:3100 manually."
fi
