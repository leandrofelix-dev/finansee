# Arquitetura

## Visão geral

```mermaid
flowchart TB
  Client[ViteFrontend] -->|HTTP_cookies| Routes[HttpRoutes]
  Routes --> Presenters[Presenters_HATEOAS]
  Presenters --> UseCases[ApplicationUseCases]
  UseCases --> Domain[DomainServices]
  UseCases --> Repos[PrismaRepositories]
  Domain --> Repos
```

## Camadas

### `src/http/`

Rotas Express, middleware, presenters HATEOAS e schemas Zod de entrada.

- **Rotas:** montadas em `/api/v1`
- **Middleware:** `cors`, `helmet`, `express.json`, error handler (RFC 7807)
- **Presenters:** convertem entidades de domínio → `{ data, _links, _actions? }`

### `src/application/`

Use cases que orquestram domínio + repositórios. Um use case por operação (ex.: `CreateCategory`, `GetDashboard`).

### `src/domain/`

Regras puras, sem Express nem Prisma. Migradas de `nextjs/src/lib/finance.ts`, `income.ts`, `fixed-expense.ts`.

### `src/infrastructure/`

Prisma client, better-auth, upload de arquivos.

### `src/config/`

Validação de variáveis de ambiente com Zod (`env.ts`).

## Estrutura de pastas

```
api/src/
├── app.ts              # createApp() — middleware + rotas
├── server.ts           # bootstrap HTTP
├── config/env.ts
├── domain/             # Fase 3
├── application/        # Fase 4
├── infrastructure/
│   ├── prisma/client.ts
│   └── auth/           # Fase 2
└── http/
    ├── routes/
    ├── middleware/
    ├── hateoas/
    ├── presenters/
    └── schemas/
```

## Fluxo de uma requisição

1. Express recebe request em `/api/v1/...`
2. Middleware de auth valida sessão (Fase 2)
3. Rota valida body/query com Zod
4. Use case executa regra de domínio + persistência
5. Presenter monta resposta HATEOAS
6. Error handler converte exceções em Problem Details

## Convenções

- Prefixo de API: `/api/v1`
- Porta padrão: `3001` (Next.js legado usa `3000`)
- Node fixado: `24.16.0`
