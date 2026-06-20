# Testes

## API (`api/`)

```bash
cd api
npm test
```

| Stack | Uso |
|-------|-----|
| Vitest | Runner |
| supertest | HTTP integration (`tests/health.test.ts`) |
| Domain tests | Regras de negócio (`tests/domain/business-rules.test.ts`) |

Lint/typecheck: `npm run lint` (`tsc --noEmit`).

### Convenções

- Testes de domínio: puros, sem Express/Prisma quando possível
- Testes HTTP: contra `createApp()` com supertest
- Regras documentadas em [api/docs/BUSINESS-RULES.md](../api/docs/BUSINESS-RULES.md) devem ter cobertura em `tests/domain/`

## Frontend (`frontend/`)

```bash
cd frontend
npm test
```

| Stack | Uso |
|-------|-----|
| Vitest | Runner |
| jsdom | Ambiente DOM |
| `tests/setup.ts` | Setup global |

Arquivos atuais:

- `tests/api-client.test.ts` — `resolveApiUrl`, `hasLink`, `apiGet`, erros RFC 7807
- `tests/routes.test.ts` — rotas registradas no `AppRouter`

Lint/typecheck: `npm run lint`.

Build de produção inclui typecheck: `npm run build`.

## CI local (checklist)

```bash
# API
cd api && npm run lint && npm test

# Frontend
cd frontend && npm run lint && npm test && npm run build
```

Requer API e banco apenas para testes de integração manuais — os testes automatizados atuais não dependem de Postgres rodando (exceto se adicionar testes e2e no futuro).
