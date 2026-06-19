# Finanças — Frontend

SPA **Vite + React** que consome a API HATEOAS em [`../api/`](../api/). Renderiza apenas o que o payload permitir (`_links`, `_actions`).

## Requisitos

- Node.js **24.16.0** (`.nvmrc`)
- API rodando em `http://localhost:3001`

## Início rápido

```bash
cd frontend
nvm use
cp .env.example .env
npm install
npm run dev    # http://localhost:5173
```

Em dev, o Vite faz proxy de `/api` e `/uploads` para a API.

## Scripts

| Script | Descrição |
|--------|-----------|
| `npm run dev` | Vite dev server |
| `npm run build` | Typecheck + build produção |
| `npm run preview` | Preview do build |
| `npm test` | Vitest |
| `npm run lint` | Typecheck |

## Documentação (LLMs)

Leia [`docs/README.md`](docs/README.md) primeiro.

## Stack

- Vite 7, React 19, React Router 7, TypeScript
- better-auth/react, Tailwind v4, shadcn CSS tokens
- Cliente HTTP HATEOAS em `src/lib/api-client.ts`

## Estado

| Fase | Status |
|------|--------|
| Fase 1 — Scaffold | Concluída |
| Fase 2 — Auth + layout | Pendente |
| Fase 3 — Agregados | Pendente |
| Fase 4 — CRUD HATEOAS | Pendente |
| Fase 5 — Profile + polish | Pendente |
| Fase 6 — Testes + cleanup | Pendente |
