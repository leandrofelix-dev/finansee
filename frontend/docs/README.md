# Documentação do Frontend — Índice

Leia nesta ordem ao entrar no projeto.

| Arquivo | Conteúdo |
|---------|----------|
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Camadas, fluxo auth → API → UI |
| [ROUTES.md](./ROUTES.md) | Rotas React ↔ endpoints API |
| [HATEOAS-UI.md](./HATEOAS-UI.md) | Padrões para `_links` e `_actions` |
| [MIGRATION.md](./MIGRATION.md) | Histórico da migração do monolito Next.js |

## Princípios

1. **Sem regras de negócio** — saldo, projeções, calendário vêm da API
2. **HATEOAS-driven** — botões/forms só se `_links` / `_actions` existirem
3. **Descoberta** — `GET /api/v1/me` após login

## Referência cruzada

- API HATEOAS: [`../../api/docs/HATEOAS.md`](../../api/docs/HATEOAS.md)
- Regras de negócio: [`../../api/docs/BUSINESS-RULES.md`](../../api/docs/BUSINESS-RULES.md)

## Status

**Migração concluída.** Frontend Vite + React Router com auth, dashboard CRUD, calendário, projeções e perfil.

### Comandos

```bash
npm install
npm run dev      # http://localhost:5173
npm run lint
npm run build
npm test
```

Requer a API em `http://localhost:3001` (proxy Vite encaminha `/api` e `/uploads`).
