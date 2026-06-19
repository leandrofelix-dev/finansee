# Finances API

API REST com HATEOAS para o app de finanças pessoais. Toda regra de negócio vive aqui; o frontend Vite apenas renderiza o que o payload permitir.

## Requisitos

- Node.js **24.16.0** (ver `.nvmrc`)
- Docker e Docker Compose (PostgreSQL)

## Início rápido

```bash
cd api
nvm use          # ou: fnm use / volta use
cp .env.example .env
docker compose up -d
npm install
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

## Documentação (para LLMs e humanos)

Leia nesta ordem:

1. [docs/README.md](./docs/README.md) — índice e contexto
2. [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) — camadas e fluxo
3. [docs/DOMAIN.md](./docs/DOMAIN.md) — entidades e glossário
4. [docs/BUSINESS-RULES.md](./docs/BUSINESS-RULES.md) — regras numeradas (RN-xxx)
5. [docs/HATEOAS.md](./docs/HATEOAS.md) — `_links`, `_actions`, relações
6. [docs/API-CONTRACTS.md](./docs/API-CONTRACTS.md) — exemplos de payload

## Stack

- Express 5, TypeScript, Prisma 6, PostgreSQL
- Zod (validação), better-auth (Fase 2)
- Vitest + supertest

## Origem

Migrado de [../nextjs/](../nextjs/). O monolito Next.js permanece até o frontend Vite estar pronto.
