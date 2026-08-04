# Variáveis de ambiente

Referência para desenvolvimento local. Porta canônica da API: **3001**.

Em **produção** não use `.env` — configure `FINANSEE_*` no `ecosystem.config.cjs` do servidor (ver [DEPLOY.md](./DEPLOY.md)).

## Dev (`.env` na raiz do monorepo)

```bash
cp .env.example .env
```

| Variável | Default | Descrição |
|----------|---------|-----------|
| `NODE_ENV` | `development` | Ambiente Node |
| `FINANSEE_API_PORT` | `3001` | Porta HTTP da API |
| `FINANSEE_DATABASE_URL` | — | Connection string PostgreSQL (Prisma) |
| `FINANSEE_BETTER_AUTH_SECRET` | — | Segredo de sessão (trocar em produção) |
| `FINANSEE_BETTER_AUTH_URL` | `http://localhost:3001` | URL pública da API (deve bater com a porta) |
| `FINANSEE_BETTER_AUTH_TRUSTED_ORIGINS` | `http://localhost:5173` | Origens do frontend (vírgula) |
| `FINANSEE_CORS_ORIGIN` | `http://localhost:5173` | Origin permitida pelo CORS |
| `FINANSEE_VAPID_PUBLIC_KEY` | — | Chave pública Web Push (opcional) |
| `FINANSEE_VAPID_PRIVATE_KEY` | — | Chave privada Web Push |
| `FINANSEE_VAPID_SUBJECT` | `mailto:noreply@finansee.local` | Subject VAPID |
| `FINANSEE_PUSH_SYNC_INTERVAL_MS` | `3600000` | Intervalo do job de sync push (1h) |
| `VITE_API_URL` | _(vazio)_ | Base da API no frontend (build-time Vite) |

Validação da API em [`api/src/config/env.ts`](../api/src/config/env.ts). O Vite lê o `.env` da raiz via `envDir`.

### Web Push (PWA / iOS)

1. Gere chaves: `cd api && npx web-push generate-vapid-keys --json`
2. Preencha `FINANSEE_VAPID_*` no `.env` da raiz e reinicie a API
3. No iPhone: Safari → Compartilhar → **Adicionar à Tela de Início** → sino → **Ativar notificações**
4. Produção exige **HTTPS**

### PostgreSQL (Docker)

`docker compose` na pasta `api/` sobe Postgres na porta **5432**:

```env
FINANSEE_DATABASE_URL="postgresql://postgres:postgres@localhost:5432/finances?schema=public"
```

## Frontend em produção (`serve-dist.mjs`)

Definidas no PM2 (não no `.env` de dev):

| Variável | Default | Descrição |
|----------|---------|-----------|
| `FINANSEE_API_PROXY_URL` | `http://127.0.0.1:3001` | Upstream da API |
| `FINANSEE_FRONTEND_HOST` | `0.0.0.0` | Bind do static server |
| `FINANSEE_FRONTEND_PORT` | `5173` | Porta do static server |

## Proxy Vite (dev)

Com `npm run dev` no frontend, `/api` e `/uploads` vão para `http://localhost:3001`. Com `VITE_API_URL` vazio (recomendado), o browser usa same-origin + proxy.

## Checklist de alinhamento

1. `FINANSEE_API_PORT` e `FINANSEE_BETTER_AUTH_URL` usam a **mesma porta**
2. `FINANSEE_CORS_ORIGIN` e `FINANSEE_BETTER_AUTH_TRUSTED_ORIGINS` incluem `http://localhost:5173`
3. PostgreSQL acessível na `FINANSEE_DATABASE_URL`
