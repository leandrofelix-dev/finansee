# HATEOAS na UI

## Formato consumido

Espelha [`../../api/docs/HATEOAS.md`](../../api/docs/HATEOAS.md).

```typescript
type HateoasResponse<T> = {
  data: T;
  _links: Record<string, Link>;
  _actions?: Action[];
  _meta?: Record<string, unknown>;
};
```

## Padrões (Fase 4+)

### Botão de editar

```tsx
{hasLink(links, "update") && (
  <button onClick={() => openEditForm(resource)}>Editar</button>
)}
```

### Mutação

```tsx
await followLink(resource._links.delete);
await reload();
```

### Ações dinâmicas

Despesas fixas expõem `_actions` com `mark-payment`. Renderizar forms a partir de `action.fields`.

## Implementação atual (Fase 1)

- [`src/lib/api-client.ts`](../src/lib/api-client.ts) — `followLink`, `hasLink`
- [`src/hooks/useHateoasActions.ts`](../src/hooks/useHateoasActions.ts)
- [`src/components/HateoasActions.tsx`](../src/components/HateoasActions.tsx) — placeholder

## Proibido

- Hardcodar `/api/v1/categories/:id` para CRUD
- Recalcular saldo, projeção ou calendário no browser
