# Deploy (build local → servidor)

O app é buildado na sua máquina, enviado por `rsync` (SSH) e aplicado no servidor com PM2. O `ecosystem.config.cjs` com as variáveis `FINANSEE_*` fica **só no servidor** (não versionado).

## Setup único

### Na máquina local

```bash
cp .deploy.env.example .deploy.env
# edite DEPLOY_HOST, DEPLOY_USER (opcional) e APP_DIR
```

### No servidor

1. Garanta Node do `.nvmrc` (nvm) e PM2.
2. Após o primeiro upload (ou copie o example manualmente):

No servidor, com o mesmo usuário do deploy (`DEPLOY_USER`), Node via nvm (versão do `.nvmrc`) e PM2:

```bash
# se ainda não tiver nvm/node:
# curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
# . "$HOME/.nvm/nvm.sh" && nvm install 24.16.0 && npm i -g pm2

cd ~/finansee   # ou seu APP_DIR
cp ecosystem.config.example.cjs ecosystem.config.cjs
# edite FINANSEE_* (DB, auth, URLs, VAPID…)
. "$HOME/.nvm/nvm.sh" && nvm use
export NODE_BIN="$(which node)"
pm2 start ecosystem.config.cjs
pm2 save
```

Não use `.env` em produção — as vars vão no bloco `env` do ecosystem.

## Cada release

Na raiz do repo:

```bash
npm run release
```

Equivalente a `release:build` + `release:upload`:

1. Build do monorepo → pasta `.release/`
2. `rsync` para `APP_DIR` (preserva `ecosystem.config.cjs` do servidor)
3. No servidor: `npm ci --omit=dev` → `prisma migrate deploy` → `pm2 reload`

### Só build / só upload

```bash
npm run release:build
npm run release:upload
```

## Variáveis de deploy (local)

| Variável | Obrigatória | Descrição |
|----------|-------------|-----------|
| `DEPLOY_HOST` | sim | Host SSH |
| `DEPLOY_USER` | não | Default: `$USER` |
| `APP_DIR` | não | Path no servidor (default no example) |

Defina em `.deploy.env` (gitignored) ou exporte no shell (shell tem precedência se já estiver exportado antes do `source`).

## Cuidados

- O primeiro `rsync --delete` em um `APP_DIR` que ainda seja um checkout git completo **apaga** o que não está no artefato (código-fonte, `.git`, etc.). Use um diretório dedicado ao release.
- Engines nativos do Prisma são instalados no **servidor** (`npm ci`), então build em x86 e runtime ARM (Orange Pi) é ok para o JS.
- `VITE_API_URL` é build-time; em prod same-origin via proxy do `serve-dist.mjs`, deixe vazio no build.
