#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MONOREPO_ROOT="$(cd "$ROOT_DIR/.." && pwd)"
cd "$ROOT_DIR"

if [[ -z "${FINANSEE_DATABASE_URL:-}" ]]; then
  if [[ -f "$MONOREPO_ROOT/.env" ]]; then
    set -a
    # shellcheck disable=SC1091
    source "$MONOREPO_ROOT/.env"
    set +a
  fi
fi

if [[ -z "${FINANSEE_DATABASE_URL:-}" ]]; then
  echo "FINANSEE_DATABASE_URL is required (export it or set in .env na raiz)" >&2
  exit 1
fi

# Prisma may append `?schema=public`; libpq/pg_dump reject that query param.
pg_dump_url() {
  python3 - "$1" <<'PY'
import sys
import urllib.parse

url = urllib.parse.urlparse(sys.argv[1])
query = urllib.parse.parse_qs(url.query, keep_blank_values=True)
query.pop("schema", None)
flat = {key: values[-1] for key, values in query.items()}
new_query = urllib.parse.urlencode(flat)
print(urllib.parse.urlunparse(url._replace(query=new_query)))
PY
}

PG_DUMP_URL="$(pg_dump_url "$FINANSEE_DATABASE_URL")"

BACKUP_DIR="${BACKUP_DIR:-$ROOT_DIR/backups}"
mkdir -p "$BACKUP_DIR"
STAMP="$(date +%Y%m%d_%H%M%S)"
BACKUP_FILE="$BACKUP_DIR/pre-migrate_${STAMP}.sql"

echo "==> Backup: $BACKUP_FILE"
pg_dump "$PG_DUMP_URL" --no-owner --no-acl -f "$BACKUP_FILE"

echo "==> prisma migrate deploy"
npx prisma migrate deploy

echo "==> backfill parcelas"
npx tsx prisma/scripts/backfill-parcelas.ts

echo "==> verify migration parity"
npx tsx prisma/scripts/verify-migration-parity.ts

echo "==> Done"
