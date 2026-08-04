#!/usr/bin/env bash
set -euo pipefail

APP_DIR="${APP_DIR:-$HOME/finansee}"
cd "$APP_DIR"

# SSH non-interactive muitas vezes não carrega nvm — força aqui
export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
if [[ -s "$NVM_DIR/nvm.sh" ]]; then
  # shellcheck disable=SC1091
  source "$NVM_DIR/nvm.sh"
fi
# Alguns installs só estão no bashrc
if ! command -v nvm >/dev/null 2>&1 && [[ -s "$HOME/.bashrc" ]]; then
  # shellcheck disable=SC1091
  source "$HOME/.bashrc" || true
fi

NODE_VERSION="$(tr -d '[:space:]' < .nvmrc)"

if command -v nvm >/dev/null 2>&1; then
  nvm use "$NODE_VERSION" || nvm install "$NODE_VERSION"
fi

for candidate in \
  "${NVM_BIN:-}" \
  "$NVM_DIR/versions/node/v${NODE_VERSION}/bin" \
  "$NVM_DIR/versions/node/${NODE_VERSION}/bin"
do
  if [[ -n "$candidate" && -x "${candidate}/node" ]]; then
    export PATH="${candidate}:$PATH"
    break
  fi
done

if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "==> node/npm não encontrados no servidor (PATH sem Node ${NODE_VERSION})."
  echo "    Entre no servidor como o usuário do deploy e rode:"
  echo "      curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash"
  echo "      . \"\$HOME/.nvm/nvm.sh\""
  echo "      nvm install ${NODE_VERSION}"
  echo "      npm i -g pm2"
  echo "    Depois: npm run release:upload de novo."
  exit 1
fi

echo "==> Node $(node -v) | npm $(npm -v) (esperado: v${NODE_VERSION})"

if [[ ! -f ecosystem.config.cjs ]]; then
  echo "==> ecosystem.config.cjs não encontrado."
  echo "    No servidor:"
  echo "      cd $APP_DIR"
  echo "      cp ecosystem.config.example.cjs ecosystem.config.cjs"
  echo "      # edite FINANSEE_*"
  exit 1
fi

echo "==> Exportando FINANSEE_* do ecosystem.config.cjs"
eval "$(
  node -e '
const path = require("path");
const eco = require(path.join(process.cwd(), "ecosystem.config.cjs"));
const env = Object.assign({}, eco.apiEnv || {}, eco.frontendEnv || {});
for (const app of eco.apps || []) {
  Object.assign(env, app.env || {});
}
for (const [key, value] of Object.entries(env)) {
  if (key === "NODE_ENV") continue;
  if (typeof value !== "string" && typeof value !== "number") continue;
  process.stdout.write("export " + key + "=" + JSON.stringify(String(value)) + "\n");
}
'
)"

echo "==> npm ci (produção, API + shared-types)"
# --ignore-scripts: evita prepare/husky (dev-only) no servidor; generate roda abaixo
npm ci --omit=dev --workspace=finances-api --include-workspace-root --ignore-scripts

echo "==> prisma generate"
npm exec -w finances-api -- prisma generate

echo "==> Migrações"
npm exec -w finances-api -- prisma migrate deploy

echo "==> PM2 reload/start"
export NODE_BIN="$(command -v node)"
if ! command -v pm2 >/dev/null 2>&1; then
  echo "==> pm2 não encontrado. Instale: npm i -g pm2"
  exit 1
fi
if pm2 describe finances-api >/dev/null 2>&1; then
  pm2 reload ecosystem.config.cjs --update-env
else
  pm2 start ecosystem.config.cjs
fi

echo "==> Release aplicada."
