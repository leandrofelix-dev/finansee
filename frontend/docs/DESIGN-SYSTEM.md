# Design System — financee

Guia visual do frontend. **Fonte da verdade dos tokens:** [`src/index.css`](../src/index.css).

## Identidade

| Atributo | Diretriz |
|----------|----------|
| Nome | **financee** (tokens `--financee-*`) |
| Tom | Dark-first, premium, mobile fintech |
| Fonte | **Poppins** 400–800 |
| Accent | Azul `#1E9BFF`; gradiente azul→laranja para AI |
| Locale | `pt-BR`, BRL |

## Tokens principais

| Token | Valor | Uso |
|-------|-------|-----|
| `--financee-bg` | `#000000` | Fundo |
| `--financee-surface` | `#121212` | Cards |
| `--financee-surface-elevated` | `#1C1C1E` | Inputs, nav |
| `--financee-gradient` | `#3D5563` → `#1E3330` (aço → teal escuro) | CTAs, barras, destaques |
| `--financee-gradient-start` / `--end` | stops da marca | charts, rings |
| `--financee-radius-lg` | `24px` | Cards |
| `--financee-radius-pill` | `9999px` | Botões |

## Componentes

- **Botões:** pill; primary = gradiente da marca; `resolveColorGradient(hex)` em cores customizadas
- **Categorias/cartões:** gradiente auto gerado da cor base → ~28% mais escura (`lib/color-gradient.ts`)
- **Sem pastéis:** badges e status usam superfície escura + borda/ texto saturado
- **Toast:** `.financeeToast*`
- **Logo:** `FinanceeLogo` — `/logo2.png` (dark), `/logo1.png` (light), `/iso.png` (ícone)

Aliases legados `--fynix-*` apontam para `--financee-*` (remoção futura).

Plano completo: [FINANCEE-REDESIGN-PLAN.md](./FINANCEE-REDESIGN-PLAN.md).
