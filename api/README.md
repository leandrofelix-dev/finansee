# Finances API

API REST com HATEOAS para o app de finanças pessoais. Toda regra de negócio vive aqui; o frontend Vite apenas renderiza o que o payload permitir.

## Requisitos

- Node.js **24.16.0** (ver `.nvmrc`)
- Docker e Docker Compose (PostgreSQL)

## Início rápido

Instale dependências na **raiz** do monorepo (`npm install` em `../`), depois:

```bash
# na raiz do monorepo
cp .env.example .env
cd api
nvm use          # ou: fnm use / volta use
docker compose up -d
npm run db:setup   # primeira vez
npm run dev
```

A API fica em `http://localhost:3001`.

## Scripts

| Script | Descrição |
|--------|-----------|
| `npm run dev` | Servidor com hot reload (tsx) |
| `npm run build` | Compila TypeScript → `dist/` |
| `npm run start` | Produção (`node dist/server.js`) |
| `npm test` | Testes (Vitest + supertest) |
| `npm run db:setup` | Schema + seed |
| `npm run lint` | Typecheck (`tsc --noEmit`) |

## Documentação

Leia nesta ordem:

1. [docs/README.md](./docs/README.md) — índice
2. [../docs/ENV.md](../docs/ENV.md) — variáveis e portas
3. [../docs/AUTH.md](../docs/AUTH.md) — autenticação
4. [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) — camadas e fluxo
5. [docs/DOMAIN.md](./docs/DOMAIN.md) — entidades e glossário
6. [docs/BUSINESS-RULES.md](./docs/BUSINESS-RULES.md) — regras numeradas (RN-xxx)
7. [docs/HATEOAS.md](./docs/HATEOAS.md) — `_links`, `_actions`, relações
8. [docs/API-CONTRACTS.md](./docs/API-CONTRACTS.md) — endpoints + OpenAPI

## Stack

- Express 5, TypeScript, Prisma 6, PostgreSQL
- Zod (validação), better-auth
- Vitest + supertest

## Monorepo

Frontend SPA em [../frontend/](../frontend/). Visão geral: [../README.md](../README.md).
