# Atomic Design

Convenção de organização de componentes herdada do monolito Next.js. As pastas definem o nível de abstração; a direção de imports deve respeitar a hierarquia.

```mermaid
flowchart TB
  Pages["src/pages/"]
  Templates["components/templates/"]
  Organismos["components/organismos/"]
  Moleculas["components/moleculas/"]
  Atoms["components/atoms/"]
  Pages --> Templates
  Pages --> Atoms
  Templates --> Organismos
  Templates --> Moleculas
  Templates --> Atoms
  Organismos --> Moleculas
  Organismos --> Atoms
  Moleculas --> Atoms
```

## Camadas

### Atoms — `src/components/atoms/`

Primitivos de UI sem lógica de domínio.

- **shadcn/ui**: `input`, `card`, `dialog`, `table`, `select`, `calendar`…
- **`base-button`** — botão shadcn sem semântica do app
- **`Button`** — wrapper com variantes do produto (`primary`, `secondary`, `danger`, `alert`, `loading`)

Atoms só importam outros atoms.

### Moleculas — `src/components/moleculas/`

Combinações reutilizáveis, ainda genéricas.

| Componente | Papel |
|------------|-------|
| `FormControls` | `Field`, `DateInput`, selects compostos |
| `CrudPanel` | cabeçalho + busca + botão cadastrar |
| `FormScreen` | formulário com navegação de volta |
| `Modal` | wrapper de dialog |
| `TableActions` / `TableColumns` | células e ações de tabela |
| `ColorPicker` | seletor de cor (categorias) |

Moleculas importam atoms e, se necessário, outras moleculas.

### Organismos — `src/components/organismos/`

Blocos de UI com propósito claro na interface.

- **Shell**: `Sidebar`, `AppHeader`, `BottomDock`, `AuthGuard`, `AppToast`
- **Dashboard** (`organismos/dashboard/`): `BalanceHero`, `MetricCards`, `CashflowChart`, `CategoryDonut`, `RecentTransactionsTable`…

Organismos importam atoms, moleculas e outros organismos do mesmo domínio (ex.: `AppHeader` → `UserAvatarButton`).

### Templates — `src/components/templates/`

Telas de feature que montam organismos, moleculas e integração com a API.

| Template | Uso |
|----------|-----|
| `FinanceDashboard` | hub CRUD do dashboard (`initialTab` por rota) |
| `FinanceCalendar` | calendário financeiro |
| `ProjectionPlanner` | projeções |

Templates podem ter CSS Modules próprios (`*.module.css`).

### Pages — `src/pages/`

Adaptadores finos para o React Router. Em geral delegam para um template:

```tsx
export function CardsPage() {
  return <FinanceDashboard initialTab="cards" />;
}
```

Várias rotas (`/cards`, `/categories`…) reutilizam o mesmo template com `initialTab` diferente. Telas simples (login, registro) podem usar atoms diretamente, sem template intermediário.

## Onde colocar código novo

| Se for… | Coloque em… |
|---------|-------------|
| Input, botão, card puro | `atoms/` |
| Campo + label, linha de tabela, modal genérico | `moleculas/` |
| Sidebar, gráfico, painel de métricas | `organismos/` |
| Tela inteira (calendário, dashboard) | `templates/` |
| Só wiring de rota | `src/pages/` |

## Regras de import

1. **Não importar para cima** — um atom não importa molecula, organismo ou template.
2. **Preferir composição** — reutilizar `CrudPanel`, `FormControls`, `TableColumns` em vez de duplicar markup.
3. **Lógica de domínio na API** — componentes formatam e renderizam; saldo, projeções e calendário vêm do backend (ver [README.md](./README.md)).
4. **HATEOAS na UI** — botões e forms condicionados a `_links` / `_actions` (ver [HATEOAS-UI.md](./HATEOAS-UI.md)).

## Estilo visual

Tokens de marca em `src/index.css`. Guia completo: [DESIGN-SYSTEM.md](./DESIGN-SYSTEM.md).

- **`--fynix-*`** — cores, superfícies, bordas, radius do produto
- Mapeados para tokens **shadcn** (`--primary`, `--card`, `--muted`…)
- Aliases legados `--notion-*` — não usar em código novo

Estilo misto, conforme a origem do componente:

- **Tailwind** + classes utilitárias em componentes novos
- **CSS Modules** em templates e partes do shell/dashboard migradas

Preferir tokens CSS e classes semânticas documentadas em DESIGN-SYSTEM.md.

## Convenções de nomenclatura

- Pastas em **português**: `moleculas`, `organismos` (herança do monolito — não renomear para inglês).
- Arquivos de componente em **PascalCase**: `CrudPanel.tsx`, `BalanceHero.tsx`.
- Subpastas por domínio quando há vários organismos relacionados: `organismos/dashboard/`.

## Exceções aceitas

| Caso | Motivo |
|------|--------|
| `LoginPage` / `RegisterPage` usam atoms direto | telas simples, sem template dedicado |
| `FinanceDashboard` concentra fetch + CRUD | legado da migração; evitar crescer ainda mais — extrair para organismos quando possível |
| Lógica de apresentação em organismos (ex.: `computeFinanceScore`) | formatação/score visual; não substitui regras de negócio da API |

## Referência

- Design visual: [DESIGN-SYSTEM.md](./DESIGN-SYSTEM.md)
- Estrutura geral: [ARCHITECTURE.md](./ARCHITECTURE.md)
- Histórico da migração: [MIGRATION.md](./MIGRATION.md)
