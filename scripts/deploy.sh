#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [[ -s "${NVM_DIR:-$HOME/.nvm}/nvm.sh" ]]; then
  # shellcheck disable=SC1091
  source "${NVM_DIR:-$HOME/.nvm}/nvm.sh"
  nvm use
fi

export PATH="${NVM_BIN:-$HOME/.nvm/versions/node/$(cat .nvmrc)/bin}:$PATH"

echo "==> Node $(node -v) (esperado: v$(cat .nvmrc))"

echo "==> Limpando node_modules (raiz + workspaces)"
rm -rf node_modules api/node_modules frontend/node_modules packages/shared-types/node_modules

echo "==> npm ci"
npm ci

echo "==> Binários nativos (rollup/lightningcss)"
bash scripts/install-native-deps.sh

echo "==> Migrações"
npm exec -w finances-api -- prisma migrate deploy

echo "==> Build"
npm run build

echo "==> Deploy concluído. Reinicie o PM2:"
echo "    export NODE_BIN=\"\$(which node)\""
echo "    pm2 reload ecosystem.config.cjs --update-env"
