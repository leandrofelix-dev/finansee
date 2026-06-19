# Arquitetura do Frontend

```mermaid
flowchart TB
  subgraph browser [Browser]
    Router[ReactRouter]
    Pages[Pages]
    Hooks[useApiQuery]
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

React Router — `ProtectedLayout` (AuthGuard + shell) e `GuestLayout` (auth).

### `src/pages/`

Uma page por rota. Dashboard reutiliza `FinanceDashboard` com `initialTab` por path.

### `src/lib/api-client.ts`

- `apiGet`, `apiGetCollection`, `followLink`
- Erros RFC 7807 → `ApiError`
- URLs resolvidas via `VITE_API_URL`

### `src/hooks/`

- `useApiQuery` — GET com estado loading/error + `_links`
- `useHateoasActions` — helpers `canUpdate`, `canDelete`, `actions`

### `src/components/`

UI migrada do monolito Next.js. Mutations via `apiFetchJson`; toasts via `AppToaster`.

## Dev proxy

`vite.config.ts` encaminha `/api` e `/uploads` para `localhost:3001`.

## Variáveis

| Var | Default | Uso |
|-----|---------|-----|
| `VITE_API_URL` | `http://localhost:3001` | Base da API |
