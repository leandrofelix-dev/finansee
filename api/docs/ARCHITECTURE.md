# Arquitetura

## Visão geral

```mermaid
flowchart TB
  Client[ViteFrontend] -->|HTTP_cookies| Routes[HttpRoutes]
  Routes --> Domain[DomainBuilders]
  Routes --> Hateoas[HATEOAS_resources]
  Routes --> Prisma[PrismaClient]
  Domain --> Prisma
  Hateoas --> Routes
```

## Camadas

### `src/http/`

Rotas Express, middleware, helpers HATEOAS e validação de entrada nas próprias rotas (Zod ou parsing inline).

- **Rotas:** montadas em `/api/v1` ([`routes/v1/`](../src/http/routes/v1/))
- **Middleware:** `cors`, `helmet`, `express.json`, auth (`require-auth`), error handler (RFC 7807)
- **HATEOAS:** [`hateoas/resources.ts`](../src/http/hateoas/resources.ts) e [`hateoas/types.ts`](../src/http/hateoas/types.ts) — `_links`, `_actions`, envelopes de coleção/recurso
- **Helpers:** serialização, filtros de listagem ([`utils/`](../src/http/utils/))

Não há pasta `application/` nem camada de use cases separada: cada rota orquestra Prisma + funções de domínio e monta a resposta HATEOAS.

### `src/domain/`

Regras puras e **builders** que transformam payload ou entidades persistidas em estruturas de negócio. Sem Express nem imports de Prisma nos módulos centrais.

| Módulo | Exemplos |
|--------|----------|
| `finance/` | período financeiro, workflow mensal, agregados |
| `installment/` | `buildInstallmentData`, `buildInstallmentParcels` |
| `invoice/` | fatura, recálculo de `expectedAmount` |
| `card/` | ciclo de fechamento/vencimento |
| `income/`, `fixed-expense/`, `user/` | regras por entidade |

**Parcelas:** o modelo Prisma `Parcela` (tabela `parcela`) materializa cada cobrança com FK opcional para `FaturaCartao`. `PagamentoParcela` permanece para pagamentos manuais em DINHEIRO. A API expõe **`parcelas`** via `resolveInstallmentParcels` (preferência por linhas persistidas; fallback computado).

### `src/http/schemas/` (validação Zod)

Schemas de entrada por recurso em [`schemas/`](../src/http/schemas/). Rotas validam body/query com `parseBody` antes de chamar builders de domínio.

### `packages/shared-types/` (monorepo)

Tipos e enums compartilhados entre API e frontend (HATEOAS, `TipoRecorrencia`, `FormaPagamento`, etc.).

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
├── domain/
│   ├── finance/
│   ├── installment/    # installment.ts, parcels.ts
│   ├── invoice/
│   ├── card/
│   └── ...
├── infrastructure/
│   ├── prisma/client.ts
│   └── auth/
└── http/
    ├── routes/v1/      # uma rota por recurso REST
    ├── middleware/
    ├── hateoas/
    └── utils/
```

## Fluxo de uma requisição

1. Express recebe request em `/api/v1/...`
2. Middleware de auth valida sessão (rotas protegidas)
3. Rota valida body/query e consulta/atualiza via Prisma
4. Builders de domínio aplicam regras (ex.: `buildInstallmentData`, `buildInstallmentParcels`)
5. Helpers HATEOAS montam `{ data, _links, _actions? }`
6. Error handler converte exceções em Problem Details

## Convenções

- Prefixo de API: `/api/v1`
- Porta padrão: `3001`
- Node fixado: `24.16.0`
- PostgreSQL local: `docker compose up -d` em `api/` (porta **5432**, DB `finances`)
