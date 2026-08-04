# Autenticação

Sessão via **better-auth** com cookies HTTP. A API valida a sessão; o frontend apenas mantém o cookie (`credentials: "include"`).

## Fluxo

```mermaid
sequenceDiagram
  participant Browser
  participant Frontend as Frontend_5173
  participant API as API_3001
  Browser->>Frontend: Login form
  Frontend->>API: POST /api/v1/auth/sign-in/email
  API-->>Browser: Set-Cookie session
  Frontend->>API: GET /api/v1/me (opcional, descoberta)
  API-->>Frontend: user + _links
```

## Endpoints

| Método | Path | Uso |
|--------|------|-----|
| * | `/api/v1/auth/*` | Rotas better-auth (sign-in, sign-up, sign-out, session) |
| GET | `/api/v1/me` | Usuário autenticado + links HATEOAS das coleções |

Configuração da API: [`api/src/infrastructure/auth/`](../api/src/infrastructure/auth/).

## Frontend

| Arquivo | Papel |
|---------|-------|
| [`frontend/src/lib/auth-client.ts`](../frontend/src/lib/auth-client.ts) | Cliente better-auth (`basePath: /api/v1/auth`) |
| [`frontend/src/components/organismos/AuthGuard.tsx`](../frontend/src/components/organismos/AuthGuard.tsx) | Redireciona não autenticados para `/auth/login` |
| [`frontend/src/routes/GuestLayout.tsx`](../frontend/src/routes/GuestLayout.tsx) | Redireciona autenticados para `/` |
| [`frontend/src/routes/ProtectedLayout.tsx`](../frontend/src/routes/ProtectedLayout.tsx) | Shell autenticado + `AuthGuard` |

### Registro com avatar

1. `signUp` via better-auth
2. Após sessão ativa, `POST /api/v1/upload` (multipart) em [`apiUpload`](../frontend/src/lib/api-helpers.ts)
3. `updateUser` com URL do avatar

### Descoberta HATEOAS

Princípio documentado: após login, chamar `GET /api/v1/me` ([`getMe()`](../frontend/src/lib/api-client.ts)) para obter links das coleções.

**Estado atual:** o dashboard carrega coleções via links de `/me`; mutations usam `followLink`. Ver [frontend/docs/HATEOAS-UI.md](../frontend/docs/HATEOAS-UI.md).

## Variáveis relacionadas

Ver [ENV.md](./ENV.md): `FINANSEE_BETTER_AUTH_SECRET`, `FINANSEE_BETTER_AUTH_URL`, `FINANSEE_BETTER_AUTH_TRUSTED_ORIGINS`, `FINANSEE_CORS_ORIGIN`, `VITE_API_URL`.

## Erros comuns

| Sintoma | Causa provável |
|---------|----------------|
| Loop de login | `FINANSEE_BETTER_AUTH_URL` com porta errada |
| CORS bloqueado | `FINANSEE_CORS_ORIGIN` sem `http://localhost:5173` |
| Cookie não enviado | `fetch` sem `credentials: "include"` |
| 401 em `/me` | Sessão expirada ou usuário não logado |
