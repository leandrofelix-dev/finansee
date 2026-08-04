#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
RELEASE="$ROOT/.release"

if [[ -s "${NVM_DIR:-$HOME/.nvm}/nvm.sh" ]]; then
  # shellcheck disable=SC1091
  source "${NVM_DIR:-$HOME/.nvm}/nvm.sh"
  nvm use
fi

export PATH="${NVM_BIN:-$HOME/.nvm/versions/node/$(cat .nvmrc)/bin}:$PATH"

echo "==> Node $(node -v) (esperado: v$(cat .nvmrc))"

if [[ ! -d node_modules ]]; then
  echo "==> npm ci"
  npm ci
fi

echo "==> Binários nativos para build (rollup/lightningcss)"
bash scripts/install-native-deps.sh

echo "==> Build local"
npm run build

echo "==> Montando .release/"
rm -rf "$RELEASE"
mkdir -p \
  "$RELEASE/api/dist" \
  "$RELEASE/frontend/dist" \
  "$RELEASE/frontend/scripts" \
  "$RELEASE/packages/shared-types/dist" \
  "$RELEASE/scripts"

rsync -a --delete api/dist/ "$RELEASE/api/dist/"
rsync -a api/prisma/ "$RELEASE/api/prisma/"
cp api/package.json "$RELEASE/api/"
cp api/prisma.config.ts "$RELEASE/api/" 2>/dev/null || true

rsync -a --delete frontend/dist/ "$RELEASE/frontend/dist/"
cp frontend/scripts/serve-dist.mjs "$RELEASE/frontend/scripts/"
cp frontend/package.json "$RELEASE/frontend/"

rsync -a --delete packages/shared-types/dist/ "$RELEASE/packages/shared-types/dist/"
cp packages/shared-types/package.json "$RELEASE/packages/shared-types/"

cp package.json package-lock.json .nvmrc "$RELEASE/"
cp ecosystem.config.example.cjs "$RELEASE/"
cp scripts/apply-release.sh "$RELEASE/scripts/"
chmod +x "$RELEASE/scripts/apply-release.sh"

echo "==> Release pronto em .release/"
echo "    Envie com: npm run release:upload"
