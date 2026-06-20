# Design System — Fynix

Guia visual do frontend de finanças pessoais. Define identidade, tokens, componentes e padrões de interface. **Fonte da verdade dos tokens:** [`src/index.css`](../src/index.css).

## Identidade

| Atributo | Diretriz |
|----------|----------|
| Nome do produto | **Fynix** (tokens `--fynix-*`) |
| Tom | Claro, confiável, focado em dinheiro sem ser agressivo |
| Estilo | SaaS financeiro moderno — superfícies limpas, verde como ação principal |
| Densidade | Confortável: espaçamento generoso, hierarquia legível |
| Locale | `pt-BR`, moeda **BRL** (`formatCurrency` em [`src/lib/format.ts`](../src/lib/format.ts)) |

### Princípios visuais

1. **Clareza antes de decoração** — números e status financeiros devem ser escaneáveis em segundos.
2. **Verde = ação positiva** — saldo, entradas, CTA principal; vermelho/âmbar só para saídas, alertas e perigo.
3. **Superfícies em camadas** — fundo (`bg`) → card (`surface`) → hover; bordas sutis, sombras leves.
4. **Consistência shadcn + Fynix** — primitivos shadcn mapeados para tokens `--fynix-*`; não hardcodar hex em componentes novos.
5. **Mobile-first no shell** — sidebar desktop, bottom dock no mobile; padding reduzido abaixo de 768px.

---

## Stack de implementação

| Camada | Tecnologia |
|--------|------------|
| CSS | Tailwind v4 + `@theme inline` |
| Primitivos | shadcn/ui (`atoms/`) |
| Ícones | [Lucide React](https://lucide.dev) — tamanho padrão **16–17px** em nav, **14px** em tabelas |
| Tokens | CSS custom properties `--fynix-*` → aliases shadcn `--primary`, `--muted`, etc. |

Organização de componentes: [ATOMIC-DESIGN.md](./ATOMIC-DESIGN.md).

---

## Cores

### Marca (light mode)

| Token | Hex | Uso |
|-------|-----|-----|
| `--fynix-accent` | `#10b981` | Primary, links, ring, gráficos |
| `--fynix-accent-dark` | `#059669` | Texto em fundos accent, hover |
| `--fynix-accent-light` | `#d1fae5` | Fundos suaves |
| `--fynix-accent-muted` | `#ecfdf5` | Nav ativa, ícones de toast |

### Superfícies e texto

| Token | Hex | Uso |
|-------|-----|-----|
| `--fynix-bg` | `#f9fafb` | Fundo da página |
| `--fynix-surface` | `#ffffff` | Cards, modais, inputs |
| `--fynix-sidebar` | `#f9fafb` | Sidebar / shell lateral |
| `--fynix-text` | `#111827` | Texto principal |
| `--fynix-muted` | `#6b7280` | Labels, meta, placeholders |
| `--fynix-border` | `#e5e7eb` | Bordas, divisores |
| `--fynix-hover` | `#f3f4f6` | Hover neutro, badges default |

### Semânticas

| Token | Fundo | Texto típico | Uso |
|-------|-------|--------------|-----|
| `--fynix-success` | `#d1fae5` | `#047857` | Pago, sucesso, badge-success |
| `--fynix-warning` | `#fef3c7` | `#b45309` | Pendente, fechada, badge-warning |
| `--fynix-danger` | `#fee2e2` | `#b91c1c` | Erro, exclusão, badge-danger |

### Valores monetários

Use classes globais (não inventar cores):

| Classe | Cor | Quando |
|--------|-----|--------|
| `.amount-positive` | `#059669` | Entradas, saldo favorável |
| `.amount-negative` | `#dc2626` | Saídas, despesas |

Em tabelas: prop `tone="positive" | "negative"` em `MoneyCell`.

### Dark mode

Ativado com classe `.dark` no ancestral. Accent sobe para `#34d399`; fundos vão para slate (`#0f172a`, `#111827`). Preferir tokens semânticos (`text-muted-foreground`, `bg-card`) em código novo — eles já reagem ao tema.

### Mapeamento shadcn

```text
--primary       → --fynix-accent
--background    → --fynix-bg
--card          → --fynix-surface
--muted-foreground → --fynix-muted
--destructive   → --fynix-danger (fundo)
--ring          → --fynix-accent
```

**Não usar** aliases `--notion-*` em código novo (legado).

---

## Tipografia

### Família

```css
font-family: ui-sans-serif, system-ui, sans-serif;
```

Sem fonte customizada — performance e neutralidade.

### Escala

| Nível | Tamanho | Peso | Uso | Exemplo |
|-------|---------|------|-----|---------|
| Display | `clamp(1.5rem, 3vw, 2rem)` | 800 | Título de página | `.title` em templates |
| Eyebrow | `0.76rem` | 700, uppercase, `0.1em` tracking | Contexto de seção | "Dashboard", "Simulação temporal" |
| Section | `1rem` | 700 | Título de card/painel | `.panelTitle`, `.cardTitle` |
| Body | `0.875rem` (`text-sm`) | 400–500 | Texto geral, tabelas | Tailwind `text-sm` |
| Meta | `0.8rem` | 400 | Subtítulos, hints | `.panelMeta`, `.cardMeta` |
| Caption | `0.75rem` | 600 | Badges | `.badge` |

### Regras

- Títulos de página: **no máximo uma linha de eyebrow + um título** — evitar parágrafos longos no header.
- Valores financeiros grandes: `font-weight: 700–800`, `letter-spacing: -0.02em` a `-0.03em` quando display.
- Não usar mais de **3 pesos** na mesma tela (400, 600, 700/800).

---

## Espaçamento e layout

### Grid do app

```text
.app-shell
  ├── Sidebar (desktop)
  ├── .app-main
  │     ├── AppHeader
  │     └── .app-content  ← padding: 24px 28px 32px (desktop)
  └── BottomDock (mobile)
```

| Breakpoint | Comportamento |
|------------|---------------|
| `≥ 768px` | Sidebar visível, padding content 24/28/32 |
| `< 768px` | Shell em coluna, padding 16/18 + safe-area para dock |

### Espaçamento entre blocos

| Contexto | Gap |
|----------|-----|
| Página (`.page`) | `20px` |
| Stack de overview | `16px` |
| Grid de dashboard (cards) | `16px` |
| Dentro de card/painel | `16–20px` padding |

### Raio

| Token | Valor | Uso |
|-------|-------|-----|
| `--fynix-radius` | `14px` | Inputs, botões shadcn (`--radius`) |
| `--fynix-radius-lg` | `16px` | Cards, painéis, CrudPanel |
| `rounded-full` / `999px` | — | Badges, avatares |

Tailwind derivados: `--radius-sm` até `--radius-4xl` em `@theme inline`.

### Sombras

| Token | Valor | Uso |
|-------|-------|-----|
| `--shadow-card` | `0 1px 3px rgba(15,23,42,0.08)` | Cards padrão |
| `--shadow-soft` | `0 4px 24px rgba(15,23,42,0.06)` | Elevação sutil |
| Balance hero | `0 12px 32px rgba(16,185,129,0.28)` | Destaque verde (dashboard) |
| Toast | `0 18px 45px rgba(15,23,42,0.12)` | `.fynixToast` |

Evitar sombras pesadas fora desses padrões.

---

## Componentes

### Botões

Use [`Button`](../src/components/atoms/Button.tsx) — não `base-button` diretamente.

| Variante | Uso |
|----------|-----|
| `primary` (default) | Ação principal — salvar, cadastrar, confirmar |
| `secondary` | Ações secundárias, filtros, navegação |
| `danger` | Excluir, ações destrutivas |
| `alert` | Atenção não destrutiva (ex.: marcar pendente) |
| `loading` | Estado de submit — mostra spinner |

Tamanhos: `default` (h-10), `sm` (h-8), `lg` (h-11), `icon` (32px).

Ícone + label: gap `8px`, ícone **16px** em botões default.

`IconButton` / `BackButton`: ações compactas em tabelas e formulários.

### Inputs e formulários

- Atoms: `Input`, `Label`, `Select`, `Textarea` — borda `border-input`, focus `ring-ring/50`.
- Moléculas: `Field` + `StyledInput` / `DateInput` / `MoneyInput` em [`FormControls`](../src/components/moleculas/FormControls.tsx).
- Agrupamento: `Form` + `FormActions` — botão primário à direita em desktop.

Estados obrigatórios: `disabled` com `opacity-50`, `aria-invalid` para erros de validação.

### Cards e painéis

**Padrão shadcn** (telas simples — login, perfil):

```tsx
<Card>
  <CardHeader><CardTitle>…</CardTitle></CardHeader>
  <CardContent>…</CardContent>
</Card>
```

**Padrão Fynix** (dashboard, CRUD):

- Borda `1px solid var(--fynix-border)`
- `border-radius: var(--fynix-radius-lg)`
- `background: var(--fynix-surface)`
- `box-shadow: var(--shadow-card)`
- Header com título 700 + meta em `--fynix-muted`

`CrudPanel` encapsula esse padrão para listagens com busca e filtros.

### Tabelas

- Atom `Table` + moléculas `TableColumns` (`ColumnHead`, `MoneyCell`, `ActionsCell`).
- Cabeçalho: ícone Lucide + label curto.
- Linha clicável só quando `onEdit` existe (`cursor-pointer`).
- Ações à direita: `TableActions` (editar lápis, excluir lixeira).

### Badges de status

Classes globais em `index.css`:

```html
<span class="badge">Neutro</span>
<span class="badge badge-success">Paga</span>
<span class="badge badge-warning">Fechada</span>
<span class="badge badge-danger">Vencida</span>
```

Ou `StatusCell` nas tabelas com `invoiceStatusTone` / `debtStatusTone`.

### Navegação

| Elemento | Estilo ativo | Estilo inativo |
|----------|--------------|----------------|
| Sidebar link | `bg-accent text-accent-foreground` | `text-muted-foreground hover:bg-muted` |
| Bottom dock | Ícone + label, mesma lógica de `isLinkActive` | — |

Logo/marca: ícone `Leaf` + wordmark — verde accent.

### Toast (`AppToast`)

- Host: `.fynixToastHost`
- Variantes: default (accent), `error`, `info`, `loading`
- Animação: `180ms` fade + translate
- Largura máx: `380px`

### Balance Hero (destaque financeiro)

Gradiente marca: `linear-gradient(135deg, var(--fynix-accent), var(--fynix-accent-dark))`. Texto em `var(--primary-foreground)`. Único bloco que pode usar gradiente forte — não replicar em outros cards sem motivo.

### Moléculas de layout

| Componente | Uso |
|------------|-----|
| `PageHeader` | Eyebrow + título + descrição; prop opcional `actions` para controles à direita (ex.: navegação de mês, formulário de data) |
| `AuthShell` | Páginas guest (login/registro): fundo `bg-background`, card centralizado |
| `FormAlert` | Erros de formulário com tokens de perigo |
| `ThemeToggle` | Alternância claro/escuro no `AppHeader` |

### Valores monetários

| Classe | Uso |
|--------|-----|
| `.amount-positive` | Entradas, saldos favoráveis |
| `.amount-negative` | Saídas, dívidas |
| `.amount-neutral` | Valores sem conotação (totais, projeções) |

Preferir `formatCurrency()` + uma dessas classes em vez de cores hex ou classes de módulo CSS.

### Tema escuro

Tokens em `.dark` no `index.css`. Inicialização em `main.tsx` (`localStorage` + `prefers-color-scheme`). Toggle via `ThemeToggle` + hook `useTheme`.

---

## Ícones

- Biblioteca: **Lucide React** exclusivamente.
- Tamanhos: `14` (tabelas/ações), `16` (botões), `17` (nav sidebar).
- Categorias financeiras: mapa em `categoryIconOptions` no dashboard — manter nomes PascalCase alinhados à API (`CircleDollarSign`, `ShoppingCart`, etc.).
- Ícones decorativos: `text-muted-foreground`, nunca competir com valores numéricos.

---

## Motion

| Uso | Duração | Easing |
|-----|---------|--------|
| Toast enter/exit | `180ms` | ease |
| Hover cores | `transition-colors` (Tailwind default) | — |
| Botão press | `active:translate-y-px` (base-button) | — |
| Loading | `Loader2` + `animate-spin` | linear |

Evitar animações longas ou que atrasem feedback de ações financeiras.

---

## Padrões de conteúdo financeiro

| Tipo | Formato | Onde |
|------|---------|------|
| Moeda | `R$ 1.234,56` | `formatCurrency()` |
| Data | `dd/mm/aaaa` | `formatDate()` |
| Mês/ano | `mm/aaaa` | `formatMonthYear()` |
| Recorrência | Label da API ou `incomeRecurrenceLabel()` | Tags de recorrência |

Cores de categoria: definidas pelo usuário (`Category.color` hex) — usar em `CategoryTag`, donut e barras de alocação.

---

## Checklist para UI nova

- [ ] Cores via token (`bg-card`, `text-muted-foreground`) ou `var(--fynix-*)` — **sem hex solto**
- [ ] Botão via `Button` com variante semântica correta
- [ ] Valores com `formatCurrency` e classes `amount-positive` / `amount-negative`
- [ ] Status com `badge-*` ou `StatusCell`
- [ ] Espaçamento alinhado à escala (múltiplos de 4px; preferir 12, 16, 20, 24)
- [ ] Responsivo: testar `< 768px` com bottom dock
- [ ] Focus visível (`focus-visible:ring`) em controles interativos
- [ ] Componente na camada Atomic Design correta

---

## Anti-padrões

| Evitar | Preferir |
|--------|----------|
| `#10b981` inline em componentes | `bg-primary` ou `var(--fynix-accent)` |
| `--notion-*` | `--fynix-*` / tokens shadcn |
| Novo CSS Module para card simples | Tailwind + tokens existentes |
| Múltiplos estilos de botão custom | Variantes de `Button` |
| Texto vermelho/verde sem classe semântica | `.amount-*` ou `MoneyCell` tone |
| Sombras `box-shadow` arbitrárias | `--shadow-card` / `--shadow-soft` |

---

## Referências no código

| Arquivo | Conteúdo |
|---------|----------|
| [`src/index.css`](../src/index.css) | Tokens, badges, toast, layout shell |
| [`src/components/atoms/`](../src/components/atoms/) | Primitivos shadcn |
| [`src/components/moleculas/FormControls.tsx`](../src/components/moleculas/FormControls.tsx) | Campos de formulário |
| [`src/components/moleculas/PageHeader.tsx`](../src/components/moleculas/PageHeader.tsx) | Cabeçalho de página reutilizável |
| [`src/components/moleculas/AuthShell.tsx`](../src/components/moleculas/AuthShell.tsx) | Shell de autenticação |
| [`src/hooks/useTheme.ts`](../src/hooks/useTheme.ts) | Tema claro/escuro |
| [`src/components/templates/*.module.css`](../src/components/templates/) | Layout de páginas (legado — preferir Tailwind em código novo) |

---

## Evolução

Para alinhar a um kit externo (ex.: Untitled UI), atualizar primeiro `--fynix-*` em `index.css` e validar contraste WCAG AA em texto e badges. Depois ajustar variantes em `base-button` e atoms shadcn.

Documentos relacionados: [ATOMIC-DESIGN.md](./ATOMIC-DESIGN.md), [ARCHITECTURE.md](./ARCHITECTURE.md).
