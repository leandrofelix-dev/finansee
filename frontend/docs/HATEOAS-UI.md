# HATEOAS na UI

Espelha [`../../api/docs/HATEOAS.md`](../../api/docs/HATEOAS.md).

## Formato consumido

```typescript
type HateoasResponse<T> = {
  data: T;
  _links: Record<string, Link>;
  _actions?: Action[];
  _meta?: Record<string, unknown>;
};
```

Tipos em [`src/types/hateoas.ts`](../src/types/hateoas.ts).

## Descoberta (`GET /api/v1/me`)

Após autenticação, `ApiDiscoveryProvider` em [`ProtectedLayout`](../src/routes/ProtectedLayout.tsx) chama `getMe()` e expõe links via [`useApiDiscovery()`](../src/context/ApiDiscoveryContext.tsx).

Componentes consomem `links.dashboard`, `links.categorias`, `links.search`, etc. — sem paths hardcoded.

## Clientes HTTP

| Módulo | Uso |
|--------|-----|
| [`api-client.ts`](../src/lib/api-client.ts) | `apiGet`, `apiGetCollection`, `followLink`, `hasLink`, `getMe` |
| [`hateoas-helpers.ts`](../src/lib/hateoas-helpers.ts) | `fetchCollection`, `itemCrudLinks`, `linkWithQuery`, `itemAllowsUpdate` |
| [`api-helpers.ts`](../src/lib/api-helpers.ts) | `apiUpload`, `incomeRecurrenceLabel` (não-HATEOAS) |

## Padrões

### Leitura de coleção

```tsx
const { links: meLinks } = useApiDiscovery();
const { data, links } = await fetchCollection<Categoria>(meLinks?.categorias);
```

### Botão condicional

```tsx
{hasLink(links, "create") && <button onClick={onCreate}>Cadastrar</button>}
```

### Mutação via link

```tsx
await followLink(itemCrudLinks(collectionLinks, id).delete!);
await reload();
```

### Ações dinâmicas

Despesas fixas: `fixedExpensePaymentLink(collectionHref, id)` para marcar pagamento no mês.

## Implementação

| Arquivo | Papel |
|---------|------|
| [`src/context/ApiDiscoveryContext.tsx`](../src/context/ApiDiscoveryContext.tsx) | `getMe()` + links globais |
| [`src/components/templates/dashboard/hooks/useDashboardData.ts`](../src/components/templates/dashboard/hooks/useDashboardData.ts) | Carregamento de coleções, filtros e links HATEOAS |
| [`src/hooks/useHateoasActions.ts`](../src/hooks/useHateoasActions.ts) | `canCreate`, `canUpdate`, `canDelete` |
| [`src/components/templates/FinanceDashboard.tsx`](../src/components/templates/FinanceDashboard.tsx) | CRUD via discovery + `followLink` |

## Proibido

- Hardcodar `/api/v1/...` para CRUD ou agregados em código novo
- Recalcular saldo, projeção ou calendário no browser

## Links por item em listas

A API retorna `_links` na coleção (`create`, `self`), não em cada item. O frontend deriva `update`/`delete` com `itemCrudLinks(collectionLinks, id)` a partir do `self` da coleção — alinhado aos presenters da API.

Condições de negócio (fatura `PAGA`, dívida paga) são checadas em `itemAllowsUpdate` / `itemAllowsDelete`.
