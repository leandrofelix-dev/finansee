# Plano de redesign — financee

Plano de implementação para reformular o frontend de finanças pessoais (hoje **Fynix** / “Finanças”) para a identidade **financee**, alinhada às referências visuais do Behance.

**Status:** implementado (Fases 0–6)  
**Escopo:** apenas frontend (`finances-frontend`) — sem mudanças de API ou regras de negócio  
**Locale:** mantém `pt-BR` e BRL

---

## 1. Objetivo

Transformar a interface de um SaaS financeiro claro (verde `#10b981`, light-first, system font) em um app **dark-first**, premium e mobile-oriented, com:

- Tipografia **Poppins**
- Paleta preta + superfícies `#121212` / `#1C1C1E`
- Accent **azul elétrico** `#1E9BFF` (ações) + **gradiente azul→laranja** (AI e destaques)
- Raio generoso (24–32px) e botões pill
- Grid **16pt** (margens/gutters 16px)

O comportamento funcional (CRUD, HATEOAS, rotas, hooks) permanece; muda identidade visual, shell e composição de telas.

---

## 2. Referências

| Projeto | Link | O que absorver |
|---------|------|----------------|
| AI Finance Assistant | [Behance #234235215](https://www.behance.net/gallery/234235215/AI-Finance-Assistant-Finance-App-UIUX-Design) | Gradiente accent, chat AI, gauges, CTAs brancos, bottom nav com botão AI central |
| Money Management (Palace) | [Behance #232460623](https://www.behance.net/gallery/232460623/Money-Management-Mobile-App-UIUX-Design) | **Poppins**, grid 16pt, azul `#1E9BFF`, profile pill, cartão VISA, dock flutuante,downloads, barras com textura diagonal |

Documento de tokens atual (legado): [DESIGN-SYSTEM.md](./DESIGN-SYSTEM.md) — será substituído/atualizado na Fase 1.

---

## 3. Decisões de design (síntese)

| Tema | Decisão |
|------|---------|
| Modo padrão | **Dark** (`localStorage`: `financee-theme`) |
| Light mode | Fase 2+ (opcional); foco inicial só dark |
| Fonte | **Poppins** 400/500/600/700/800 via Google Fonts |
| Primary CTA | Azul sólido `#1E9BFF` (Receive, salvar, confirmar) |
| Accent especial | Gradiente `135deg, #007AFF → #FF8C66` (AI, gauges, hero secundário) |
| CTA alternativo | Pill branco + texto preto (onboarding, “Transfer Now”) |
| Superfícies | Sem bordas visíveis; contraste `#000` → `#121212` → `#1C1C1E` |
| Sombras | Mínimas; glow só no botão AI (`0 0 40px rgba(30,155,255,0.25)`) |
| Ícones | Lucide (já no projeto), stroke fino, 16–18px |
| Logo | Squircle azul + mark geométrico “F” + wordmark **financee** |
| Desktop | Sidebar dark estreita; conteúdo max-width ~1200px com cards iguais ao mobile |
| Mobile | Bottom dock flutuante pill + safe-area |

---

## 4. Tokens CSS (fonte da verdade futura)

Implementar em `src/index.css` como `--financee-*`, com aliases shadcn (`--primary`, `--background`, etc.) apontando para os novos tokens.

```css
/* Superfícies */
--financee-bg: #000000;
--financee-bg-soft: #020202;
--financee-surface: #121212;
--financee-surface-elevated: #1C1C1E;
--financee-surface-muted: #15191C;

/* Texto */
--financee-text: #FFFFFF;
--financee-muted: #8E8E93;
--financee-muted-soft: #A0A0A0;

/* Marca */
--financee-primary: #1E9BFF;
--financee-primary-hover: #0085FF;
--financee-secondary-teal: #162A26;
--financee-border: #0C1E2C;
--financee-gradient: linear-gradient(135deg, #007AFF 0%, #FF8C66 100%);
--financee-gradient-card: linear-gradient(145deg, #162A26 0%, #000000 100%);

/* Semânticas */
--financee-success: #34C759;
--financee-danger: #FF453A;
--financee-expense: #FF4D4D;

/* Layout */
--financee-grid-margin: 16px;
--financee-grid-gutter: 16px;
--financee-space-section: 24px;
--financee-space-card: 20px;

/* Raio */
--financee-radius-sm: 12px;
--financee-radius: 20px;
--financee-radius-lg: 24px;
--financee-radius-xl: 32px;
--financee-radius-pill: 9999px;
```

**Migração de tokens:** `--fynix-*` → `--financee-*` com aliases temporários `--fynix-*: var(--financee-*)` para não quebrar CSS Modules legados de uma vez.

---

## 5. Fases de implementação

### Fase 0 — Preparação (0,5 dia)

**Objetivo:** baseline e critérios de pronto.

| # | Tarefa | Arquivos |
|---|--------|----------|
| 0.1 | Capturar screenshots do app atual (dashboard, login, mobile) | — |
| 0.2 | Definir checklist visual de aceite (seção 8) | este doc |
| 0.3 | Branch de trabalho `feat/financee-redesign` | git |

**Critério de aceite:** referência visual “antes” salva; branch criada.

---

### Fase 1 — Fundação visual (1–2 dias)

**Objetivo:** tokens, fonte, tema dark default, rebranding mínimo.

| # | Tarefa | Arquivos |
|---|--------|----------|
| 1.1 | Definir tokens `--financee-*` + mapeamento shadcn | `src/index.css` |
| 1.2 | Importar Poppins (400–800) | `index.html` |
| 1.3 | Trocar `fynix-theme` → `financee-theme` | `src/main.tsx`, `src/hooks/useTheme.ts` |
| 1.4 | Dark como default; remover dependência de light no primeiro paint | `src/main.tsx` |
| 1.5 | Renomear título e meta | `index.html` |
| 1.6 | Atualizar classes globais (badges, amounts, toast, shell padding) | `src/index.css` |
| 1.7 | Renomear `.fynixToast*` → `.financeeToast*` | `index.css`, `AppToast.tsx` |
| 1.8 | Atualizar documentação de tokens | `docs/DESIGN-SYSTEM.md` |

**Critério de aceite:**
- App abre em dark com Poppins
- Cores primárias azuis; fundo preto
- Nenhuma regressão de build/lint
- Wordmark “financee” no `<title>`

---

### Fase 2 — Primitivos e botões (1–2 dias)

**Objetivo:** atoms shadcn e variantes de botão no novo estilo.

| # | Tarefa | Arquivos |
|---|--------|----------|
| 2.1 | Primary = azul pill; secondary = outline dark; danger/alert ajustados | `atoms/base-button.tsx`, `atoms/Button.tsx` |
| 2.2 | Inputs/selects: fundo `#1C1C1E`, radius 20px, sem borda forte | `atoms/input.tsx`, `select.tsx`, `textarea.tsx` |
| 2.3 | Cards: `bg-card` sem shadow pesada, radius 24px | `atoms/card.tsx` |
| 2.4 | Badges pill semânticos (success/danger/warning) | `index.css`, `atoms/badge.tsx` |
| 2.5 | Dialog/sheet/modal dark + radius 32px | `dialog.tsx`, `sheet.tsx` |
| 2.6 | Tabela: header muted, hover `#1C1C1E` | `atoms/table.tsx` |

**Critério de aceite:**
- Formulários CRUD legíveis em dark
- Botões primários azul pill; secundários outline
- Focus ring azul visível (WCAG)

---

### Fase 3 — Shell e navegação (2–3 dias)

**Objetivo:** header, sidebar, bottom dock no estilo unificado.

| # | Tarefa | Arquivos |
|---|--------|----------|
| 3.1 | Logo financee (squircle azul + mark) | novo `atoms/FinanceeLogo.tsx` |
| 3.2 | Sidebar dark: sem borda externa, nav pill ativo | `organismos/Sidebar.tsx` |
| 3.3 | AppHeader: profile pill + busca pill + ícones circulares | `organismos/AppHeader.tsx`, `UserAvatarButton.tsx` |
| 3.4 | BottomDock: barra flutuante pill, ativo = círculo branco | `organismos/BottomDock.tsx` |
| 3.5 | Botão AI central (gradiente + glow) — link para advisor ou modal | `BottomDock.tsx` ou novo componente |
| 3.6 | AuthShell dark + logo financee | `moleculas/AuthShell.tsx` |
| 3.7 | Login/Register cards dark | `pages/LoginPage.tsx`, `RegisterPage.tsx` |
| 3.8 | Layout padding 16px mobile / 24px desktop | `index.css`, `ProtectedLayout.tsx` |

**Critério de aceite:**
- Marca “financee” em auth e sidebar
- Mobile: dock flutuante com item ativo destacado
- Desktop: sidebar coerente com tokens
- Busca e perfil funcionais

---

### Fase 4 — Dashboard overview (3–4 dias)

**Objetivo:** tela inicial alinhada às referências.

| # | Tarefa | Arquivos |
|---|--------|----------|
| 4.1 | **BalanceHero** → cartão conta: gradiente teal, saldo grande, trend verde/vermelho | `BalanceHero.tsx`, `dashboard.module.css` |
| 4.2 | Botões “Registrar entrada” (azul) / “Registrar compra” (outline) | `BalanceHero.tsx` |
| 4.3 | **MetricCards** → cards flat `#121212`, radius 24px | `MetricCards.tsx`, CSS |
| 4.4 | **CashflowChart** → barras pill; ativa azul; inativas com padrão diagonal | `CashflowChart.tsx` |
| 4.5 | **CategoryDonut** → gauge semicircular com stroke gradiente (ou manter donut estilizado) | `CategoryDonut.tsx` |
| 4.6 | **RecentTransactionsTable** → lista em pills por linha | `RecentTransactionsTable.tsx` |
| 4.7 | **PeriodWorkflowCard**, **FinanceScore** — tokens novos | organismos dashboard |
| 4.8 | **PageHeader** eyebrow + título Poppins | `moleculas/PageHeader.tsx` |
| 4.9 | Overview tab layout grid 16pt | `templates/dashboard/tabs/OverviewTab.tsx` |

**Critério de aceite:**
- Dashboard escaneável em <3s (saldo, métricas, gráfico, transações)
- Valores com `formatCurrency` + classes semânticas
- Responsivo com dock no mobile

---

### Fase 5 — Telas CRUD e templates (3–4 dias)

**Objetivo:** consistência visual em todas as rotas protegidas.

| Rota | Componente principal | Foco visual |
|------|---------------------|-------------|
| `/transactions` | `FinanceDashboard` tab | CrudPanel dark, tabela pill rows |
| `/incomes`, `/fixed`, `/debts` | idem | FormScreen dark |
| `/cards`, `/categories` | idem | ColorPicker compatível dark |
| `/installments`, `/invoices` | tabelas + timeline | Barras/listas estilizadas |
| `/installments/timeline` | `InstallmentTimeline` | CSS module → tokens financee |
| `/calendar` | `FinanceCalendar` | Células dark, accent azul |
| `/projections` | `ProjectionPlanner` | Gráfico/barra gradiente |
| `/profile` | `ProfilePage` | Card central dark |

| # | Tarefa | Arquivos |
|---|--------|----------|
| 5.1 | Migrar `FinanceDashboard.module.css` para tokens financee | CSS module |
| 5.2 | `CrudPanel`, `FormScreen`, `Modal` — header meta muted | moleculas |
| 5.3 | `PaymentStatusSelect` cores semânticas neon | module CSS |
| 5.4 | Paginação e filtros pill chips (ativo = branco) | `TablePagination`, filtros |
| 5.5 | Empty states ilustrados minimalistas | `EmptyTableState` |

**Critério de aceite:**
- Todas as rotas em [ROUTES.md](./ROUTES.md) visualmente consistentes
- Forms e tabelas usáveis em 375px e 1280px

---

### Fase 6 — AI Advisor e polish (2–3 dias)

**Objetivo:** diferencial AI e acabamento.

| # | Tarefa | Arquivos |
|---|--------|----------|
| 6.1 | **AdvisorPanel** → layout chat (user bubble `#1C1C1E`, AI sem bubble) | `AdvisorPanel.tsx` |
| 6.2 | Input pill com ícones (+, mic) na base do painel | novo subcomponente |
| 6.3 | Toast financee: glass + radius 16px | `AppToast.tsx`, CSS |
| 6.4 | NotFound / 404 dark | `NotFoundPage.tsx` |
| 6.5 | ThemeToggle: manter ou esconder até light mode existir | `ThemeToggle.tsx` |
| 6.6 | Remover aliases `--fynix-*` e `--notion-*` | `index.css` + grep codebase |
| 6.7 | Atualizar `DESIGN-SYSTEM.md` completo para financee | docs |
| 6.8 | Passada de contraste WCAG AA (texto, badges, botões) | manual + lint |

**Critério de aceite:**
- Advisor acessível pelo dock (botão AI)
- Zero referências visíveis a “Fynix” / “Finanças” na UI
- Documentação atualizada

---

## 6. Mapa de arquivos impactados

### Alta prioridade (Fase 1–3)

```
frontend/index.html
frontend/src/index.css
frontend/src/main.tsx
frontend/src/hooks/useTheme.ts
frontend/src/components/atoms/base-button.tsx
frontend/src/components/atoms/Button.tsx
frontend/src/components/moleculas/AuthShell.tsx
frontend/src/components/organismos/Sidebar.tsx
frontend/src/components/organismos/AppHeader.tsx
frontend/src/components/organismos/BottomDock.tsx
frontend/src/components/organismos/AppToast.tsx
```

### Média prioridade (Fase 4–5)

```
frontend/src/components/organismos/dashboard/*
frontend/src/components/templates/FinanceDashboard.tsx
frontend/src/components/templates/*.module.css
frontend/src/components/moleculas/CrudPanel.tsx
frontend/src/components/moleculas/FormScreen.tsx
frontend/src/components/moleculas/PageHeader.tsx
frontend/src/pages/*.tsx
```

### Baixa prioridade / limpeza (Fase 6)

```
frontend/src/lib/pagination.ts          (storage key fynix-page-size)
frontend/docs/DESIGN-SYSTEM.md
frontend/docs/FINANCEE-REDESIGN-PLAN.md (marcar fases concluídas)
```

**Fora de escopo:** `api/`, `packages/shared-types/`, testes de negócio (salvo snapshots visuais se existirem).

---

## 7. Ordem de execução recomendada

```mermaid
flowchart LR
  F0[Fase 0 Prep] --> F1[Fase 1 Tokens]
  F1 --> F2[Fase 2 Atoms]
  F2 --> F3[Fase 3 Shell]
  F3 --> F4[Fase 4 Dashboard]
  F4 --> F5[Fase 5 CRUD]
  F5 --> F6[Fase 6 AI + polish]
```

**Paralelização possível após Fase 2:**
- Fase 3 (shell) e início Fase 4 (dashboard cards) em paralelo
- Fase 5 pode ser dividida por rota (1 dev por tab)

**Entrega incremental sugerida:**
1. **MVP visual:** Fases 1–3 → app navegável dark com marca financee
2. **Dashboard:** Fase 4 → home representativa da referência
3. **Completo:** Fases 5–6 → paridade em todas as telas

---

## 8. Checklist de validação visual

Antes de considerar o redesign concluído:

- [ ] Fundo `#000000`; cards `#121212`; inputs `#1C1C1E`
- [ ] Poppins carregada; pesos corretos em títulos (700–800) e body (400–500)
- [ ] Primary actions azul `#1E9BFF`, formato pill
- [ ] Gradiente só em AI, gauges e destaques pontuais
- [ ] Radius cards ≥ 24px; botões pill
- [ ] Margens/padding múltiplos de 8/16px
- [ ] Sem hex hardcoded novo em componentes (só tokens)
- [ ] `.amount-positive` / `.amount-negative` legíveis em dark
- [ ] Mobile 375px: dock + safe-area; desktop: sidebar
- [ ] Contraste WCAG AA em texto principal e badges
- [ ] Login, dashboard e 1 CRUD testados end-to-end
- [ ] `npm run build` e `npm run lint` passando

---

## 9. Riscos e mitigações

| Risco | Impacto | Mitigação |
|-------|---------|-----------|
| CSS Modules com `--fynix-*` hardcoded | Quebra visual parcial | Aliases temporários na Fase 1; grep + migração na Fase 6 |
| Recharts/cores inline | Gráficos fora do tema | Centralizar cores em tokens no chart |
| Light mode quebrado | Usuários com tema claro salvo | Migração de storage key + fallback dark |
| Escopo creep (fluxo Touch ID, etc.) | Atraso | Touch ID / payment success = **v2**; foco em skin do que existe |
| Divergência entre 2 referências Behance | Inconsistência | Regra: azul sólido = ações; gradiente = AI/especial |

---

## 10. Estimativa

| Fase | Duração | Acumulado |
|------|---------|-----------|
| 0 | 0,5 dia | 0,5 d |
| 1 | 1–2 dias | 2,5 d |
| 2 | 1–2 dias | 4,5 d |
| 3 | 2–3 dias | 7,5 d |
| 4 | 3–4 dias | 11,5 d |
| 5 | 3–4 dias | 15,5 d |
| 6 | 2–3 dias | **18,5 d** |

Estimativa total: **~3–4 semanas** (1 dev), ou **~1,5–2 semanas** com MVP (Fases 0–4 apenas).

---

## 11. Backlog v2 (pós-MVP)

Itens das referências Behance **não** mapeados 1:1 ao app atual:

- Fluxo Payment → Success com ilustração
- Modal Touch ID / biometria
- Carrossel de cartões VISA (visual; dados vêm de `/cards`)
- Tela de investimentos / stock sparklines
- Onboarding em slides dark
- Light mode completo
- App icon e splash “financee”

---

## 12. Próximo passo

Iniciar **Fase 1** na branch `feat/financee-redesign`:

1. Tokens em `index.css`
2. Poppins + `financee-theme`
3. Rebrand mínimo (title, AuthShell, Sidebar)

Após Fase 1, validar build e screenshot antes de seguir para atoms e shell.
