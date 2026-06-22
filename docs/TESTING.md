# Testes

Dependências: `npm install` na **raiz** do monorepo.

## API (`finances-api`)

```bash
npm test -w finances-api
# ou, da raiz: npm run test:api
```

| Stack | Uso |
|-------|-----|
| Vitest | Runner |
| supertest | HTTP integration (`tests/health.test.ts`) |
| Domain tests | Regras de negócio (`tests/domain/business-rules.test.ts`) |

Lint/typecheck: `npm run lint -w finances-api`.

### Convenções

- Testes de domínio: puros, sem Express/Prisma quando possível
- Testes HTTP: contra `createApp()` com supertest
- Regras documentadas em [api/docs/BUSINESS-RULES.md](../api/docs/BUSINESS-RULES.md) devem ter cobertura em `tests/domain/`

## Frontend (`finances-frontend`)

```bash
npm test -w finances-frontend
# ou, da raiz: npm run test:frontend
```

| Stack | Uso |
|-------|-----|
| Vitest | Runner |
| jsdom | Ambiente DOM |
| `tests/setup.ts` | Setup global |

Arquivos atuais:

- `tests/api-client.test.ts` — `resolveApiUrl`, `hasLink`, `apiGet`, erros RFC 7807
- `tests/routes.test.ts` — rotas registradas no `AppRouter`

Lint/typecheck: `npm run lint -w finances-frontend`.

Build de produção inclui typecheck: `npm run build -w finances-frontend`.

## CI local (checklist)

```bash
# Na raiz
npm install
npm run lint
npm test
npm run build
```

Requer API e banco apenas para testes de integração manuais — os testes automatizados atuais não dependem de Postgres rodando (exceto se adicionar testes e2e no futuro).
