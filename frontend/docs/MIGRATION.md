# Migração nextjs → frontend

Migração concluída. O monolito Next.js foi substituído por `api/` + `frontend/`.

## Infra

- [x] Vite + React Router + Tailwind v4
- [x] api-client HATEOAS + `apiFetchJson` helpers
- [x] auth-client (better-auth/react)
- [x] AuthGuard + ProtectedLayout / GuestLayout
- [x] Proxy dev `/api` e `/uploads` → `:3001`

## Componentes

- [x] `components/atoms/*`, `moleculas/*`, `organismos/*`
- [x] `FinanceDashboard.tsx` — CRUD via rotas com `initialTab`
- [x] `FinanceCalendar.tsx` → CalendarPage
- [x] `ProjectionPlanner.tsx` → ProjectionsPage
- [x] Sidebar, AppHeader, BottomDock, AppToast

## Lib

- [x] `format.ts`, `utils.ts`, `api-helpers.ts`, `calendar-types.ts`
- [x] `navigation.ts` (React Router)
- [x] `incomeRecurrenceLabel` (helper local; dados vêm da API)

## Auth

- [x] Login / Register pages
- [x] AuthGuard no ProtectedLayout
- [x] Upload de avatar pós-registro (API exige sessão)

## Cleanup

- [x] Lint + build + testes Vitest
- [x] Pasta `nextjs/` removida
