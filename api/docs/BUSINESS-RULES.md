# Regras de Negócio

Documento **fonte da verdade** para LLMs. Cada regra tem ID único. Implementação em `src/domain/` (Fase 3+).

> Status: esqueleto — regras serão preenchidas conforme migração de [../../nextjs/src/lib/finance.ts](../../nextjs/src/lib/finance.ts).

## Recorrência (RN-001 – RN-015)

| ID | Regra |
|----|-------|
| RN-001 | Tipos válidos: `WEEKLY`, `BIWEEKLY`, `MONTHLY`, `YEARLY`, `NONE` |
| RN-002 | `WEEKLY`: `recurrenceDay` deve ser 0–6 (domingo–sábado) |
| RN-003 | `BIWEEKLY`/`MONTHLY`: `recurrenceDay` deve ser 1–31 |
| RN-004 | `YEARLY`: exige `recurrenceDay` (1–31) e `recurrenceMonth` (1–12) |
| RN-005 | Dias inválidos no mês usam `clampDay` (ex.: 31 em fev → 28/29) |
| RN-006 | Income recorrente: limite por `recurrenceCount` ou `endDate`; `endDate >= date` |
| RN-007 | Fixed expense: valor efetivo = `amount * (1 + variationMargin / 100)` |
| RN-008 | Fixed expense paga no mês não aparece no calendário |

## Snapshot financeiro (RN-020 – RN-040)

| ID | Regra |
|----|-------|
| RN-020 | `spendableIncome` = soma das ocorrências de income no mês |
| RN-021 | `balanceNow` = `incomeToDate + inflowTransactionsToDate - outflowToDate - fixedPaid` |
| RN-022 | `healthyDailySpend` = `(spendableIncome - fixedRemaining - remainingInstallment - debtProjected - invoiceProjected - nonInstallmentOutflow + inflowTransactions) / daysRemaining` |
| RN-023 | `daysRemaining` = dias até fim do mês, mínimo 1 |
| RN-024 | Alocação: `target = maxLimit ?? (allocationPercentage * spendableIncome / 100)` |
| RN-025 | `spent` por categoria = gastos diretos + fixos + parcelas + dívidas comprometidas |
| RN-026 | Parcela do mês: `installmentNumber = currentInstallment + monthsBetween(startDate, month)` |
| RN-027 | Fatura restante (snapshot): `max(0, realAmount - cardOutflowsNoMês)` se status ≠ `PAGA` |

## Calendário (RN-050 – RN-065)

| ID | Regra |
|----|-------|
| RN-050 | Ordem de itens: income → inflow → outflow → fixed → installment → debt → invoice |
| RN-051 | Parcelamento: due no `card.dueDay`; ignorar se já existe transaction no mês |
| RN-052 | Fatura: due no `card.dueDay`; valor exibido = `realAmount` |
| RN-053 | Dívida recorrente: due no `dueDay` ou dia de `date` |

## Projeção (RN-070 – RN-085)

| ID | Regra |
|----|-------|
| RN-070 | `targetDate` deve ser hoje ou futuro |
| RN-071 | Simulação dia a dia: income, fixed, installment, debt, invoice (saldo restante), transaction |
| RN-072 | Cada fatura processada uma vez por mês na projeção |

## Parcelamento (RN-090 – RN-095)

| ID | Regra |
|----|-------|
| RN-090 | `amountPerInstallment = totalAmount / totalInstallments` |
| RN-091 | Ao criar parcelamento: gera transaction OUTFLOW na `startDate` para parcela atual |

## Faturas (RN-100 – RN-105)

| ID | Regra |
|----|-------|
| RN-100 | Status: `ABERTA` → `FECHADA` → `PAGA` |
| RN-101 | Upsert por `(cardId, month, year)` |

## Autorização (RN-110)

| ID | Regra |
|----|-------|
| RN-110 | Todo recurso filtrado por `userId`; retornar 404 se não pertencer ao usuário autenticado |
