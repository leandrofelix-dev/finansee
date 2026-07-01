# Design System — finansee

Guia visual do frontend. **Fonte da verdade dos tokens:** [`src/index.css`](../src/index.css).

## Identidade

| Atributo | Diretriz |
|----------|----------|
| Nome | **finansee** (tokens `--finansee-*`) |
| Tom | Dark-first, premium, mobile fintech |
| Fonte | **Poppins** 400–800 |
| Accent | Azul `#1E9BFF`; gradiente azul→laranja para AI |
| Locale | `pt-BR`, BRL |

## Tokens principais

| Token | Valor | Uso |
|-------|-------|-----|
| `--finansee-bg` | `#000000` | Fundo |
| `--finansee-surface` | `#121212` | Cards |
| `--finansee-surface-elevated` | `#1C1C1E` | Inputs, nav |
| `--finansee-gradient` | `#3D5563` → `#1E3330` (aço → teal escuro) | CTAs, barras, destaques |
| `--finansee-gradient-start` / `--end` | stops da marca | charts, rings |
| `--finansee-radius-lg` | `24px` | Cards |
| `--finansee-radius-pill` | `9999px` | Botões |

## Componentes

- **Botões:** pill; primary = gradiente da marca; `resolveColorGradient(hex)` em cores customizadas
- **Categorias/cartões:** gradiente auto gerado da cor base → ~28% mais escura (`lib/color-gradient.ts`)
- **Sem pastéis:** badges e status usam superfície escura + borda/ texto saturado
- **Toast:** `.finanseeToast*`
- **Logo:** `finanseeLogo` — `/logo2.png` (dark), `/logo1.png` (light), `/iso.png` (ícone)

Aliases legados `--fynix-*` apontam para `--finansee-*` (remoção futura).

Plano completo: [finansee-REDESIGN-PLAN.md](./finansee-REDESIGN-PLAN.md).
