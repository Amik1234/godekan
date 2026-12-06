#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-./backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
mkdir -p "$BACKUP_DIR"

if docker compose ps postgres >/dev/null 2>&1; then
  docker compose exec -T postgres pg_dump -U "${POSTGRES_USER:-godekan}" "${POSTGRES_DB:-godekan}" | gzip > "$BACKUP_DIR/godekan_${TIMESTAMP}.sql.gz"
else
  pg_dump "${DATABASE_URI:-postgresql://godekan:godekan@localhost:5432/godekan}" | gzip > "$BACKUP_DIR/godekan_${TIMESTAMP}.sql.gz"
fi

find "$BACKUP_DIR" -name "godekan_*.sql.gz" -mtime +"$RETENTION_DAYS" -delete
echo "Backup saved: $BACKUP_DIR/godekan_${TIMESTAMP}.sql.gz"
