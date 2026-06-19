# Contratos da API

Exemplos de request/response. Prefixo base: `/api/v1`.

> Endpoints CRUD e agregados serão documentados na Fase 4–5. Abaixo: contratos já implementados na Fase 1.

## GET /api/v1

Descoberta da API.

**Response 200:**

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
  "_meta": {
    "locale": "pt-BR",
    "currency": "BRL"
  }
}
```

## GET /api/v1/health

Health check.

**Response 200:**

```json
{
  "data": { "status": "ok" },
  "_links": {
    "self": { "href": "/api/v1/health" },
    "api": { "href": "/api/v1" }
  }
}
```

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

## Endpoints planejados (Fase 2–5)

| Método | Path | Origem Next.js |
|--------|------|----------------|
| * | `/auth/*` | `api/auth/[...all]` |
| GET | `/me` | novo (HATEOAS root autenticado) |
| CRUD | `/categories`, `/cards`, `/incomes`, `/transactions` | rotas existentes |
| CRUD | `/fixed-expenses`, `/installments`, `/invoices`, `/debts` | rotas existentes |
| POST | `/fixed-expenses/:id/payments` | payments route |
| GET | `/dashboard` | `financial-advice` |
| GET | `/calendar?year&month` | `calendar` |
| GET | `/projections?targetDate` | `projections` |
| GET | `/search?q` | `search` |
| POST | `/upload` | `upload` |

Ver [BUSINESS-RULES.md](./BUSINESS-RULES.md) para regras aplicadas em cada endpoint.
