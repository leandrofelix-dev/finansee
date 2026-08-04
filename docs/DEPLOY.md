# Deploy (build → servidor + PM2)

Artefato slim (`.release/`) + `ecosystem.config.cjs` **só no servidor** (vars `FINANSEE_*`).

Há dois caminhos:

1. **Manual** na sua máquina: `npm run release`
2. **Automático** após CI verde na `main` (runner self-hosted no Orange Pi)

> GitHub-hosted runners **não** alcançam `192.168.0.x`. Por isso o deploy automático roda no Pi.

## Setup único — servidor

Com o usuário do app (ex.: `leandrofelix`):

```bash
# Node + PM2
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
. "$HOME/.nvm/nvm.sh"
nvm install 24.16.0
npm i -g pm2

mkdir -p ~/finansee
# após o primeiro release (manual ou CI), configure:
cd ~/finansee
cp ecosystem.config.example.cjs ecosystem.config.cjs
# edite FINANSEE_*
export NODE_BIN="$(which node)"
pm2 start ecosystem.config.cjs
pm2 save
```

Não use `.env` em produção.

## Setup único — deploy automático (Actions)

### 1. Runner self-hosted no Pi

No servidor, como o mesmo user do app:

1. GitHub → repo → **Settings → Actions → Runners → New self-hosted runner**
2. Labels: `self-hosted`, `Linux`, `ARM64` (o workflow exige isso)
3. Instale e inicie o serviço (`./svc.sh install && ./svc.sh start`)

O runner precisa de Node/nvm, `rsync`, `pm2` e permissão de escrita em `APP_DIR`.

### 2. Variável do repositório

**Settings → Secrets and variables → Actions → Variables**

| Nome | Exemplo | Descrição |
|------|---------|-----------|
| `DEPLOY_APP_DIR` | `/home/leandrofelix/finansee` | Path do app no Pi |

### 3. Fluxo

```text
push main → CI (GitHub) → sucesso → Deploy (self-hosted no Pi)
```

- Build do release **no Pi** (ARM nativo)
- `rsync` local para `DEPLOY_APP_DIR` (não sobrescreve `ecosystem.config.cjs`)
- `apply-release.sh` → `npm ci` + migrate + `pm2 reload`

Também dá para disparar manualmente: **Actions → Deploy → Run workflow**.

## Deploy manual (máquina local)

```bash
cp .deploy.env.example .deploy.env
# DEPLOY_HOST, DEPLOY_USER, APP_DIR
npm run release
```

| Variável | Obrigatória | Descrição |
|----------|-------------|-----------|
| `DEPLOY_HOST` | sim | Host SSH |
| `DEPLOY_USER` | não | Default: `$USER` |
| `APP_DIR` | não | Path no servidor |

Shell exportado tem precedência sobre `.deploy.env`.

SSH com senha funciona no terminal (pede 2×: rsync + apply). No CI só chave/runner local.

## Cuidados

- `rsync --delete` apaga no `APP_DIR` o que não está no artefato — use pasta dedicada, não um clone git completo.
- `VITE_API_URL` é build-time; em prod same-origin deixe vazio.
- Após mudar `ecosystem.config.cjs`: `pm2 reload ecosystem.config.cjs --update-env`.
