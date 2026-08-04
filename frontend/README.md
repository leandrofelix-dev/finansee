# finansee — Frontend

SPA **Vite + React** que consome a API HATEOAS em [`../api/`](../api/). Renderiza apenas o que o payload permitir (`_links`, `_actions`).

## Requisitos

- Node.js **24.16.0** (`.nvmrc`)
- API rodando em `http://localhost:3001`

## Início rápido

Instale dependências na **raiz** do monorepo (`npm install` em `../`), depois:

```bash
# .env na raiz do monorepo (cp .env.example .env)
cd frontend
nvm use
npm run dev    # http://localhost:5173
```

Em dev, o Vite faz proxy de `/api` e `/uploads` para a API em `localhost:3001`.

## Scripts

| Script | Descrição |
|--------|-----------|
| `npm run dev` | Vite dev server |
| `npm run build` | Typecheck + build produção |
| `npm run preview` | Preview do build |
| `npm test` | Vitest |
| `npm run lint` | Typecheck |

## Documentação

1. [docs/README.md](./docs/README.md) — índice
2. [../docs/ENV.md](../docs/ENV.md) — variáveis e portas
3. [../docs/AUTH.md](../docs/AUTH.md) — autenticação
4. [../docs/TESTING.md](../docs/TESTING.md) — testes
5. [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) — camadas
6. [docs/DESIGN-SYSTEM.md](./docs/DESIGN-SYSTEM.md) — identidade visual e tokens
7. [docs/ATOMIC-DESIGN.md](./docs/ATOMIC-DESIGN.md) — componentes
8. [docs/HATEOAS-UI.md](./docs/HATEOAS-UI.md) — padrões HATEOAS na UI

## Stack

- Vite 7, React 19, React Router 7, TypeScript
- better-auth/react, Tailwind v4, shadcn CSS tokens
- Cliente HTTP: `src/lib/api-client.ts` (HATEOAS) + `src/lib/api-helpers.ts` (legado)

## Estado

Migração **concluída**. Auth, dashboard CRUD HATEOAS, calendário, projeções, perfil e busca.

## Monorepo

Visão geral: [../README.md](../README.md).
