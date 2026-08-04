# Arquitetura do Frontend

```mermaid
flowchart TB
  subgraph browser [Browser]
    Router[ReactRouter]
    Pages[Pages]
    Hooks[useDashboardData]
    ApiClient[api-client]
  end
  subgraph backend [API :3001]
    Hateoas["/api/v1/*"]
  end
  Router --> Pages --> Hooks --> ApiClient
  ApiClient -->|"credentials include"| Hateoas
```

## Camadas

### `src/routes/`

React Router — `ProtectedLayout` (`ApiDiscoveryProvider` + `AuthGuard` + shell) e `GuestLayout` (auth).

### `src/pages/`

Uma page por rota. Dashboard reutiliza `FinanceDashboard` com `initialTab` por path.

### `src/lib/`

| Módulo | Papel |
|--------|------|
| `api-client.ts` | HATEOAS: `apiGet`, `followLink`, `hasLink`, `getMe`; erros RFC 7807 |
| `api-helpers.ts` | Legado: `apiFetchJson` (extrai `.data`), `apiUpload` |
| `auth-client.ts` | better-auth/react |
| `navigation.ts` | Links e tabs do React Router |

URLs resolvidas via `VITE_API_URL` no `.env` da raiz do monorepo (vazio em dev = proxy Vite).

### `src/hooks/`

- `useDashboardData` — carregamento de coleções e filtros do dashboard
- `useHateoasActions` — helpers `canUpdate`, `canDelete`, `actions`

### `src/components/`

UI do app de finanças. Mutations via `apiFetchJson` (legado) ou `followLink` (alvo); toasts via `AppToaster`. Organização Atomic Design: ver [ATOMIC-DESIGN.md](./ATOMIC-DESIGN.md).

### Timeline unificada de parcelamentos

- Rota: `/installments/timeline`.
- Escopo: reúne compras parceladas com `formaPagamento = CARTAO` e `formaPagamento = DINHEIRO` na mesma grade mensual (estilo Gantt).
- Visual: colunas = dias do mês; barras no dia de vencimento; sólidas (cartão) e listradas (dinheiro); card de detalhe ao selecionar.

## Dev proxy

`vite.config.ts` encaminha `/api` e `/uploads` para `localhost:3001`.

## Variáveis

| Var | Default | Uso |
|-----|---------|-----|
| `VITE_API_URL` | `http://localhost:3001` | Base da API |
