# Documentação do Frontend — Índice

Leia nesta ordem ao entrar no projeto.

| Arquivo | Conteúdo |
|---------|----------|
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Camadas, fluxo auth → API → UI |
| [DESIGN-SYSTEM.md](./DESIGN-SYSTEM.md) | Tokens, cores, tipografia, componentes visuais |
| [finansee-REDESIGN-PLAN.md](./finansee-REDESIGN-PLAN.md) | Plano de redesign dark → **finansee** (Behance) |
| [ATOMIC-DESIGN.md](./ATOMIC-DESIGN.md) | Atoms → pages, regras de composição |
| [ROUTES.md](./ROUTES.md) | Rotas React ↔ endpoints API |
| [HATEOAS-UI.md](./HATEOAS-UI.md) | Padrões para `_links` e `_actions` |
| [MIGRATION.md](./MIGRATION.md) | Histórico da migração do monolito Next.js |

## Documentação compartilhada (monorepo)

| Arquivo | Conteúdo |
|---------|----------|
| [../../docs/ENV.md](../../docs/ENV.md) | Variáveis de ambiente e portas |
| [../../docs/AUTH.md](../../docs/AUTH.md) | Sessão, better-auth, cookies |
| [../../docs/TESTING.md](../../docs/TESTING.md) | Como rodar testes |

## Princípios

1. **Sem regras de negócio** — saldo, projeções, calendário vêm da API
2. **HATEOAS-driven** — botões/forms condicionados a `_links` / `_actions` via `ApiDiscoveryProvider`
3. **Descoberta** — `GET /api/v1/me` após login (`useApiDiscovery`)

## Referência cruzada

- API HATEOAS: [`../../api/docs/HATEOAS.md`](../../api/docs/HATEOAS.md)
- Regras de negócio: [`../../api/docs/BUSINESS-RULES.md`](../../api/docs/BUSINESS-RULES.md)

## Status

**Migração concluída.** Frontend Vite + React Router com auth, dashboard CRUD, calendário, projeções, perfil e busca.

### Comandos

Na raiz do monorepo: `npm install`. Depois, neste pacote ou via workspace:

```bash
npm run dev -w finances-frontend
npm run lint -w finances-frontend
npm run build -w finances-frontend
npm test -w finances-frontend
```

Requer a API em `http://localhost:3001` (proxy Vite encaminha `/api` e `/uploads`).
