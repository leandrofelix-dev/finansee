# HATEOAS

A API usa JSON customizado inspirado em HAL. O frontend **não decide** quais ações estão disponíveis — apenas renderiza `_links` e `_actions` do payload.

## Formato de recurso

```json
{
  "data": { "id": "abc", "name": "Alimentação" },
  "_links": {
    "self": { "href": "/api/v1/categories/abc" },
    "collection": { "href": "/api/v1/categories" },
    "update": { "href": "/api/v1/categories/abc", "method": "PATCH" },
    "delete": { "href": "/api/v1/categories/abc", "method": "DELETE" }
  },
  "_actions": [],
  "_meta": { "locale": "pt-BR", "currency": "BRL" }
}
```

## Formato de coleção

```json
{
  "data": [{ "id": "abc", "name": "Alimentação" }],
  "_links": {
    "self": { "href": "/api/v1/categories" },
    "create": { "href": "/api/v1/categories", "method": "POST" }
  }
}
```

## Relações (`rel`) padronizadas

| rel | Uso |
|-----|-----|
| `self` | Recurso atual |
| `collection` | Lista pai |
| `create` | POST na coleção |
| `update` / `delete` | Mutações permitidas |
| `dashboard` | Snapshot financeiro |
| `calendar` | Mês do calendário |
| `projection` | Projeção até data |
| `search` | Busca global |
| `mark-paid` | Pagamento de despesa fixa |

## `_actions` com campos de formulário

```json
{
  "name": "mark-payment",
  "href": "/api/v1/fixed-expenses/xyz/payments",
  "method": "POST",
  "fields": [
    { "name": "month", "type": "integer", "required": true },
    { "name": "year", "type": "integer", "required": true }
  ]
}
```

## Visibilidade condicional

| Estado | Links omitidos |
|--------|----------------|
| Fatura `PAGA` | `update`, ações de fechar/pagar |
| Dívida `isPaid: true` | `update`, `delete` |
| Despesa fixa inativa | `mark-paid` |

## Entry points

- `GET /api/v1` — descoberta da API (links para health, openapi, coleções)
- `GET /api/v1/me` — usuário autenticado + links das coleções

## Implementação

- Tipos: [../src/http/hateoas/types.ts](../src/http/hateoas/types.ts)
- Presenters por entidade: [../src/http/presenters/](../src/http/presenters/)
- OpenAPI: `GET /api/v1/openapi.json`
