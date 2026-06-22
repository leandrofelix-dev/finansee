# Finanças Pessoais

Monorepo com API REST HATEOAS e frontend SPA. Toda regra de negócio vive na API; o frontend renderiza o que o payload permitir.

Workspaces npm: `api`, `frontend`, `packages/shared-types`.

## Estrutura

| Pacote | Descrição | Docs |
|--------|-----------|------|
| [`api/`](./api/) | Express + Prisma + PostgreSQL + better-auth | [api/docs/README.md](./api/docs/README.md) |
| [`frontend/`](./frontend/) | Vite + React Router + Tailwind | [frontend/docs/README.md](./frontend/docs/README.md) |
| [`packages/shared-types/`](./packages/shared-types/) | Tipos HATEOAS e enums compartilhados | — |

Documentação compartilhada: [`docs/README.md`](./docs/README.md).

## Fluxo financeiro mensal

Após configurar o **dia de início do período** no perfil (`GET/PUT /api/v1/me/preferences`), o dashboard orienta o ciclo: receita → reserva (despesa fixa `reservaEmergencia`) → demais fixos → faturas (esperado das parcelas + real editável) → gastos avulsos. Regras RN-120–RN-125 em [`api/docs/BUSINESS-RULES.md`](./api/docs/BUSINESS-RULES.md).

## Início rápido

Após migrar o banco, execute o backfill de parcelas se já houver compras parceladas:

```bash
cd api
npx tsx prisma/scripts/backfill-parcelas.ts
npx tsx prisma/scripts/verify-migration-parity.ts   # valida integridade
```

**Migração segura (backup + deploy + backfill + verify):**

```bash
cd api
./scripts/migrate-safe.sh
```

Requisitos: Node.js **24.16.0**, Docker (PostgreSQL), `pg_dump` no PATH.

## Instalação

Dependências são instaladas **uma vez na raiz** (npm workspaces). Não use `npm install` dentro de `api/` ou `frontend/`.

```bash
nvm use          # Node 24.16.0 (.nvmrc na raiz)
npm install      # postinstall roda prisma generate na API
```

Scripts úteis na raiz: `npm test`, `npm run lint`, `npm run build`, `npm run dev:api`, `npm run dev:frontend`.

## Início rápido (dev)

Requisitos: Node.js **24.16.0** (`.nvmrc` na raiz).

```bash
npm install

# 1. API
cd api
cp .env.example .env
docker compose up -d
npx prisma migrate deploy   # banco existente
# ou: npm run db:setup      # dev do zero
npm run dev                 # http://localhost:3001
# ou, da raiz: npm run dev:api

# 2. Frontend (outro terminal)
cd frontend
cp .env.example .env
npm run dev                 # http://localhost:5173
# ou, da raiz: npm run dev:frontend
```

## Produção (PM2)

Na raiz, após `git pull`. **Use Node 24** (`nvm use`); o log mostrando `node/v20.x` no PM2 indica versão errada.

```bash
cd /opt/workspace/pm2/financee   # ajuste o caminho
nvm install 24.16.0
nvm use
node -v                        # deve ser v24.16.0

rm -rf node_modules api/node_modules frontend/node_modules
npm ci
npx prisma migrate deploy --schema api/prisma/schema.prisma
npm run build

# Reinicie o daemon PM2 com o Node correto (se antes rodava Node 20)
pm2 kill
export NODE_BIN="$(which node)"
pm2 start ecosystem.config.cjs
pm2 save
```

Atualização sem trocar Node: `pm2 reload ecosystem.config.cjs --update-env`.

Se houver Nginx na frente da API, encaminhe `X-Forwarded-For` e `X-Real-IP` para o rate limit do better-auth funcionar.

Em desenvolvimento, o Vite faz proxy de `/api` e `/uploads` para a API em `localhost:3001`.

## Portas padrão

| Serviço | Porta |
|---------|-------|
| API | **3001** |
| Frontend (Vite) | **5173** |
| PostgreSQL | **5432** (Docker) |

Detalhes de variáveis de ambiente: [docs/ENV.md](./docs/ENV.md).

## Documentação (ordem sugerida)

1. [docs/ENV.md](./docs/ENV.md) — variáveis e portas
2. [docs/AUTH.md](./docs/AUTH.md) — sessão, cookies, better-auth
3. [docs/TESTING.md](./docs/TESTING.md) — testes
4. [api/docs/README.md](./api/docs/README.md) — domínio, regras, HATEOAS, contratos
5. [frontend/docs/README.md](./frontend/docs/README.md) — arquitetura UI, **design system**, rotas, Atomic Design

## Status

Migração do monolito Next.js **concluída**. Pacotes `api/` e `frontend/` são a base ativa do projeto.
