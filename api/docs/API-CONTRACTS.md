# Contratos da API

Prefixo base: `/api/v1`. Porta padrão em dev: `http://localhost:3001`.

## Fonte da verdade

**OpenAPI:** `GET /api/v1/openapi.json` — gerado em [`../src/http/routes/v1/openapi.ts`](../src/http/routes/v1/openapi.ts).

Este documento resume endpoints e exemplos de payload. Para a lista completa de rotas, use o OpenAPI.

## Descoberta e saúde

### GET /api/v1

```json
{
  "data": {
    "name": "Finances API",
    "version": "1.0.0",
    "description": "API REST com HATEOAS para finanças pessoais"
  },
  "_links": {
    "self": { "href": "/api/v1" },
    "health": { "href": "/api/v1/health" },
    "documentation": { "href": "/api/v1/openapi.json" }
  },
  "_meta": { "locale": "pt-BR", "currency": "BRL" }
}
```

### GET /api/v1/health

```json
{
  "data": { "status": "ok" },
  "_links": {
    "self": { "href": "/api/v1/health" },
    "api": { "href": "/api/v1" }
  }
}
```

### GET /api/v1/me

Requer sessão. Retorna usuário + links das coleções disponíveis. Ver [HATEOAS.md](./HATEOAS.md).

## Endpoints implementados

| Método | Path | Descrição |
|--------|------|-----------|
| * | `/auth/*` | better-auth (sign-in, sign-up, session) |
| GET | `/me` | Usuário autenticado + descoberta HATEOAS |
| GET/PUT | `/me/preferences` | Período financeiro (`financialPeriodStartDay`) |
| GET/POST | `/categories` | CRUD categorias |
| GET/PUT/DELETE | `/categories/:id` | |
| GET/POST | `/cards` | CRUD cartões |
| GET/PUT/DELETE | `/cards/:id` | |
| GET/POST | `/incomes` | CRUD receitas |
| GET/PUT/DELETE | `/incomes/:id` | |
| GET/POST | `/transactions` | CRUD transações (`?miscOnly=true` exclui parcelamentos) |
| GET/PUT/DELETE | `/transactions/:id` | |
| GET/POST | `/fixed-expenses` | CRUD despesas fixas |
| GET/PUT/DELETE | `/fixed-expenses/:id` | |
| PUT | `/fixed-expenses/:id/payments` | Marcar pagamento no mês |
| GET/POST | `/installments` | CRUD parcelamentos (lista inclui `parcels[]` por item) |
| GET/PUT/DELETE | `/installments/:id` | |
| PUT | `/installments/:id/payments` | Marcar parcela em dinheiro (`installmentNumber`, `isPaid`) |
| GET/POST | `/invoices` | Listar / upsert faturas (`expectedAmount`, `realAmountOverridden`) |
| POST | `/invoices/recalculate` | Recalcular `expectedAmount` (`?from&to&cardId`) |
| GET/PUT/DELETE | `/invoices/:id` | |
| GET/POST | `/debts` | CRUD dívidas |
| GET/PUT/DELETE | `/debts/:id` | |
| GET | `/dashboard` | Snapshot financeiro + cashflow |
| GET | `/calendar?year&month` | Calendário do mês |
| GET | `/projections?targetDate` | Projeção de saldo |
| GET | `/search?q` | Busca global |
| POST | `/upload` | Upload de arquivo (multipart `file`) |

Todas as respostas de recurso seguem `{ data, _links, _actions?, _meta? }`. Ver [HATEOAS.md](./HATEOAS.md).

## Erros (RFC 7807)

**Response 404:**

```json
{
  "type": "about:blank",
  "title": "Not Found",
  "status": 404,
  "detail": "The requested resource was not found"
}
```

**Response 400 (validação Zod):**

```json
{
  "type": "validation-error",
  "title": "Validation Error",
  "status": 400,
  "detail": "Invalid request data",
  "errors": [{ "field": "recurrenceDay", "message": "Must be 0-6 for WEEKLY" }]
}
```

## Ver também

- [HATEOAS.md](./HATEOAS.md) — formato de `_links` e `_actions`
- [BUSINESS-RULES.md](./BUSINESS-RULES.md) — regras aplicadas em cada operação
- [../docs/AUTH.md](../../docs/AUTH.md) — autenticação e cookies
