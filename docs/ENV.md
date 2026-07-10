# Variáveis de ambiente

Referência única para desenvolvimento local. Porta canônica da API: **3001**.

## API (`api/.env`)

Copie de `api/.env.example`:

```bash
cd api && cp .env.example .env
```

| Variável | Default | Descrição |
|----------|---------|-----------|
| `NODE_ENV` | `development` | Ambiente Node |
| `PORT` | `3001` | Porta HTTP da API |
| `DATABASE_URL` | — | Connection string PostgreSQL (Prisma) |
| `BETTER_AUTH_SECRET` | — | Segredo de sessão (trocar em produção) |
| `BETTER_AUTH_URL` | `http://localhost:3001` | URL pública da API (deve bater com `PORT`) |
| `BETTER_AUTH_TRUSTED_ORIGINS` | `http://localhost:5173` | Origens do frontend (vírgula) |
| `CORS_ORIGIN` | `http://localhost:5173` | Origin permitida pelo CORS |
| `VAPID_PUBLIC_KEY` | — | Chave pública Web Push (opcional; sem ela o push fica desligado) |
| `VAPID_PRIVATE_KEY` | — | Chave privada Web Push |
| `VAPID_SUBJECT` | `mailto:noreply@finansee.local` | Subject VAPID (`mailto:` ou URL HTTPS) |
| `PUSH_SYNC_INTERVAL_MS` | `3600000` | Intervalo do job que sincroniza avisos e envia push (1h) |

Validação em [`api/src/config/env.ts`](../api/src/config/env.ts).

### Web Push (PWA / iOS)

1. Gere chaves: `cd api && npx web-push generate-vapid-keys --json`
2. Preencha `VAPID_*` no `.env` da API (e reinicie)
3. No iPhone: Safari → Compartilhar → **Adicionar à Tela de Início** → abra o ícone → sino → **Ativar notificações**
4. Produção exige **HTTPS**

O job periódico (`PUSH_SYNC_INTERVAL_MS`) cria avisos e dispara push para usuários com inscrição ativa, mesmo com o app fechado.

### PostgreSQL (Docker)

`docker compose` na pasta `api/` sobe Postgres na porta **5432**. Ajuste `DATABASE_URL` conforme seu host:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/finances?schema=public"
```

O IP `192.168.0.100` em exemplos antigos era específico de um ambiente — use `localhost` ou o host do seu Docker.

## Frontend (`frontend/.env`)

```bash
cd frontend && cp .env.example .env
```

| Variável | Default | Descrição |
|----------|---------|-----------|
| `VITE_API_URL` | `http://localhost:3001` | Base da API para `fetch` direto |

Validação em [`frontend/src/config/env.ts`](../frontend/src/config/env.ts).

## Proxy Vite (dev)

Com `npm run dev` no frontend, requisições relativas a `/api` e `/uploads` são encaminhadas para `http://localhost:3001` ([`frontend/vite.config.ts`](../frontend/vite.config.ts)).

Nesse modo, `auth-client` e `api-client` usam paths relativos (`/api/v1/...`) via proxy do Vite — **sem CORS**. Com `VITE_API_URL` vazio (recomendado em dev), requisições vão para o mesmo host do browser (ex.: `http://localhost:5173/api/...`).

Se `VITE_API_URL=http://localhost:3001`, o browser chama a API diretamente (cross-origin). Nesse caso a **API precisa estar rodando** (`npm run dev:api`) e `CORS_ORIGIN` deve incluir a porta do Vite (5173, 5174, …). Em dev, o frontend ignora `http://localhost:3001` e usa o proxy mesmo assim.

## Checklist de alinhamento

Se algo falhar (auth, CORS, 404 na API):

1. `PORT` e `BETTER_AUTH_URL` na API usam a **mesma porta**
2. `CORS_ORIGIN` e `BETTER_AUTH_TRUSTED_ORIGINS` incluem `http://localhost:5173`
3. `VITE_API_URL` aponta para a API (`http://localhost:3001`)
4. Proxy Vite target = mesma porta da API
5. PostgreSQL acessível na `DATABASE_URL`
