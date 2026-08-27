# Design System — finansee

Guia visual do frontend. **Fonte da verdade dos tokens:** [`src/index.css`](../src/index.css).

## Identidade

| Atributo | Diretriz |
|----------|----------|
| Nome | **finansee** (tokens `--finansee-*`) |
| Tom | Dark-first, premium, mobile fintech — linguagem visual próxima da XP |
| Fonte | **Poppins** 400–800 |
| Accent | Amarelo `#F5C518` (configurável em Perfil → Aparência) |
| Locale | `pt-BR`, BRL |

## Tokens principais

| Token | Valor | Uso |
|-------|-------|-----|
| `--finansee-bg` | `#000000` | Fundo |
| `--finansee-surface` | `#121212` | Cards |
| `--finansee-surface-elevated` | `#1C1C1E` | Inputs, nav, ícones circulares |
| `--finansee-primary` | `#F5C518` (ou cor do usuário) | CTAs, progresso, estado ativo pontual |
| `--finansee-on-primary` | `#111111` ou `#FFFFFF` (luminância) | Texto sobre o CTA |
| `--finansee-success` | `#6DAD84` | Alta / positivo |
| `--finansee-danger-fg` | `#D88982` | Baixa / negativo |
| `--finansee-muted` | `#A1A1A6` | Labels / eixos |
| `--finansee-border` | `8%` do texto, transparente | Hairline de cards e campos |
| `--finansee-radius-sm` | `8px` | Inputs internos, ícones, swatches |
| `--finansee-radius` / `--finansee-radius-md` | `12px` | Campos, tiles, segmented |
| `--finansee-radius-lg` | `16px` | Cards, painéis, sidebar, popovers |
| `--finansee-radius-xl` | `20px` | Dialogs / sheets |
| `--finansee-radius-pill` | `9999px` | Botões, chips, avatares |

## Hierarquia

| Nível | Token | Uso |
|-------|-------|-----|
| Herói | `--finansee-text-hero` · 800 · branco | 1 valor principal (reserva) |
| Valor | `--finansee-text-value` · 700 · branco / success / danger | Métricas secundárias |
| Título | `--finansee-text-title` · 600 · branco | Headers de card/seção |
| Corpo | `--finansee-text-body` · 500 | Texto de apoio |
| Label / meta | `--finansee-text-label` / `--finansee-text-meta` · 500 · muted | Rótulos, timestamps, hints |

- Um herói por viewport; o resto fica claramente menor e mais leve.
- Labels e hints usam `--finansee-muted`, nunca `color-mix` com branco.
- Accent só em CTA, progresso e estado ativo pontual — não em caixas de informação.

## Regras de cor

- **Amarelo (ou accent) = ação.** CTAs, progresso e destaques pontuais — não caixas informativas.
- **Branco = dado e estado ativo.** Nav, chips e tabs ativos.
- **Cinza = rótulo.** Labels e timestamps.
- Gradiente da marca fica só como fallback visual; botão primário é **sólido**.

## Componentes

- **Botões:** pill; primary = accent sólido + texto `on-primary`; secondary = superfície elevada + texto neutro
- **Chips ativos:** fundo branco, texto preto (inativos: outline + muted)
- **Gráficos:** linha/área em branco (`--finansee-chart-income`); barras de fluxo de caixa usam verde/vermelho semânticos (`--finansee-success-fg` / `--finansee-danger-fg`); accent só em CTAs e progresso
- **Cards dark:** superfície `#121212` + hairline discreta, sem glow/radial de accent
- **Header:** avatar + nome à esquerda; ícones circulares (busca, olho, sino) à direita
- **Máscara de valores:** toggle no header (`finansee-hide-values`); `AmountDisplay` / `formatCurrency` respeitam o estado; gráficos borrados via CSS; a página não remonta ao alternar
- **Hierarquia na home:** 1 valor herói (reserva) → métricas secundárias menores → 1 CTA amarelo no viewport; links informativos em muted
- **Categorias/cartões:** gradiente auto gerado da cor base (`lib/color-gradient.ts`)
- **Toast:** `.finanseeToast*`
- **Radius:** não usar `px` solto nem `rounded-2xl`/`3xl`/`4xl` do Tailwind cru — os utilitários já mapeiam para os tokens `finansee`

A cor primária é persistida em `localStorage` (`finansee-accent`) e em `PUT /api/v1/me/preferences` (`accentColor`).

**Ícone do sistema:** favicon, apple-touch-icon, `theme-color` e o web manifest dinâmico são regenerados em runtime a partir da cor primária (`lib/brand-icon.ts`). O PNG estático em `/icons` permanece só como fallback antes do JS.
