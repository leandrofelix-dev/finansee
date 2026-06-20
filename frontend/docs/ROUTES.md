# Rotas

| Rota | Page | Endpoint API |
|------|------|--------------|
| `/` | DashboardPage | `GET /api/v1/dashboard` + coleções CRUD |
| `/cards` | CardsPage | `GET /api/v1/cards` |
| `/categories` | CategoriesPage | `GET /api/v1/categories` |
| `/incomes` | IncomesPage | `GET /api/v1/incomes` |
| `/fixed` | FixedPage | `GET /api/v1/fixed-expenses` |
| `/transactions` | TransactionsPage (gastos avulsos) | `GET /api/v1/transactions?miscOnly=true` |
| `/debts` | DebtsPage | `GET /api/v1/debts` |
| `/installments` | InstallmentsPage | `GET /api/v1/installments` |
| `/installments/timeline` | InstallmentsTimelinePage | `GET /api/v1/installments` |
| `/invoices` | InvoicesPage | `GET /api/v1/invoices` |
| `/calendar` | CalendarPage | `GET /api/v1/calendar` |
| `/projections` | ProjectionsPage | `GET /api/v1/projections` |
| *(header)* | AppHeader (busca) | `GET /api/v1/search?q` |
| `/profile` | ProfilePage | better-auth + `GET/PUT /api/v1/me/preferences` + `POST /api/v1/upload` |
| `/auth/login` | LoginPage | better-auth |
| `/auth/register` | RegisterPage | better-auth |
| `/404` | NotFoundPage | — |

## Layouts

- **GuestLayout** — `/auth/*` (redireciona autenticados para `/`)
- **ProtectedLayout** — Sidebar, AppHeader, BottomDock, AuthGuard, AppToaster

## Navegação

Definição de links e tabs: [`../src/lib/navigation.ts`](../src/lib/navigation.ts)

Rotas registradas em [`../src/routes/AppRouter.tsx`](../src/routes/AppRouter.tsx)

> A timeline de parcelamentos fica na navegação principal (junto de Dashboard/Calendário/Projeções) e exibe parcelamentos de cartão e de dinheiro na mesma tela.
