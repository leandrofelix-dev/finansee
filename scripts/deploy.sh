#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

echo "==> Node $(node -v) (esperado: v24.16.0)"

echo "==> Limpando node_modules (raiz + workspaces)"
rm -rf node_modules api/node_modules frontend/node_modules packages/shared-types/node_modules

echo "==> npm ci"
npm ci

echo "==> Migrações"
npx prisma migrate deploy --schema api/prisma/schema.prisma

echo "==> Build"
npm run build

echo "==> Deploy concluído. Reinicie o PM2:"
echo "    export NODE_BIN=\"\$(which node)\""
echo "    pm2 reload ecosystem.config.cjs --update-env"
