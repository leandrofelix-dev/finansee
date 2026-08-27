# Rotas

| Rota | Page | Endpoint API | Tipo domínio |
|------|------|--------------|--------------|
| `/` | DashboardPage | `GET /api/v1/dashboard` + coleções CRUD | — |
| `/charts` | ChartsPage (mobile) | `GET /api/v1/dashboard` | — |
| `/cards` | CardsPage | `GET /api/v1/cards` | `Cartao` |
| `/categories` | CategoriesPage | `GET /api/v1/categories` | `Categoria` |
| `/incomes` | IncomesPage | `GET /api/v1/incomes` | `Entrada` |
| `/fixed` | FixedPage | `GET /api/v1/fixed-expenses` | `DespesaFixa` |
| `/transactions` | TransactionsPage (gastos avulsos) | `GET /api/v1/transactions?miscOnly=true` | `Movimentacao` |
| `/debts` | DebtsPage | `GET /api/v1/debts` | `Divida` |
| `/installments` | InstallmentsPage | `GET /api/v1/installments` | `CompraParcelada` |
| `/installments/timeline` | InstallmentsTimelinePage | `GET /api/v1/installments` | `CompraParcelada` |
| `/invoices` | InvoicesPage | `GET /api/v1/invoices` | `FaturaCartao` |
| `/calendar` | CalendarPage | `GET /api/v1/calendar` | — |
| `/projections` | ProjectionsPage | `GET /api/v1/projections` | — |
| *(header)* | AppHeader (busca) | `GET /api/v1/search?q` | — |
| `/profile` | ProfilePage | better-auth + `GET/PUT /api/v1/me/preferences` + `POST /api/v1/upload` | — |
| `/auth/login` | LoginPage | better-auth | — |
| `/auth/register` | RegisterPage | better-auth | — |
| `/404` | NotFoundPage | — | — |

## Layouts

- **GuestLayout** — `/auth/*` (redireciona autenticados para `/`)
- **ProtectedLayout** — Sidebar, AppHeader, BottomDock, AuthGuard, AppToaster

## Navegação

Definição de links e tabs: [`../src/lib/navigation.ts`](../src/lib/navigation.ts)

Rotas registradas em [`../src/routes/AppRouter.tsx`](../src/routes/AppRouter.tsx)

> No mobile, o dock traz Início, Dashboards, Calendário, Timeline e Mais. A tela de dashboards (`/charts`) concentra os gráficos do overview; o início fica só com os cards. Gastos avulsos fica no menu Mais. `/debts` permanece no router (legado), mas não entra na navegação — dívida recorrente vai em Fixos, pontual em Gastos avulsos, financiamento em Parcelamentos. No desktop, a sidebar e o dashboard permanecem como estão (`/charts` redireciona para `/`).
