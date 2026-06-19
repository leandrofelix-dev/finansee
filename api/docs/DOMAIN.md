# Domínio

Glossário das entidades do sistema. Schema Prisma: [../prisma/schema.prisma](../prisma/schema.prisma).

## Entidades principais

### User

Usuário autenticado. Dono de todos os recursos financeiros.

### Category

Categoria de gasto/receita. Campos relevantes:

- `allocationPercentage` — percentual da renda mensal alocada
- `maxLimit` — teto fixo em R$ (tem prioridade sobre percentual)

### Card

Cartão de crédito.

- `closingDay` — dia de fechamento da fatura
- `dueDay` — dia de vencimento da fatura
- `limit` — limite de crédito

### CardInvoice

Fatura mensal de um cartão.

- Status: `ABERTA` | `FECHADA` | `PAGA`
- Unique: `(cardId, month, year)`
- `realAmount` — valor real informado pelo usuário

### Income

Entrada de dinheiro. Pode ser isolada ou recorrente.

- `recurrenceType`: `NONE` | `WEEKLY` | `BIWEEKLY` | `MONTHLY` | `YEARLY`
- `recurrenceCount` ou `endDate` limitam recorrências

### FixedExpense

Despesa fixa recorrente.

- `variationMargin` — margem percentual sobre o valor base
- `payments` — registros de pagamento por mês/ano

### Installment

Compra parcelada no cartão.

- `amountPerInstallment = totalAmount / totalInstallments`
- Parcela do mês calculada via `installmentNumberForMonth`

### Transaction

Movimentação avulsa (`INFLOW` ou `OUTFLOW`). Pode estar ligada a cartão, categoria ou parcelamento.

### Debt

Dívida avulsa ou recorrente. `isPaid` remove da projeção.

## Agregados computados

| Agregado | Descrição |
|----------|-----------|
| FinancialSnapshot | Resumo do mês: saldo, gasto diário saudável, alocações |
| CalendarMonth | Itens por dia do calendário |
| Projection | Simulação de saldo até uma data futura |
| MonthlyCashflow | Série histórica receita vs despesa |

## Ver também

- [BUSINESS-RULES.md](./BUSINESS-RULES.md) — fórmulas e validações
- Código legado: [../../nextjs/src/lib/finance.ts](../../nextjs/src/lib/finance.ts)
