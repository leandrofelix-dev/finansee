# Regras de Negócio

Documento **fonte da verdade** para LLMs. Cada regra tem ID único. Implementação em `src/domain/finance/`.

## Recorrência (RN-001 – RN-015)

| ID | Regra |
|----|-------|
| RN-001 | Tipos válidos: `WEEKLY`, `BIWEEKLY`, `MONTHLY`, `YEARLY`, `NONE` |
| RN-002 | `WEEKLY`: `recurrenceDay` deve ser 0–6 (domingo–sábado) |
| RN-003 | `BIWEEKLY`/`MONTHLY`: `recurrenceDay` deve ser 1–31 |
| RN-004 | `YEARLY`: exige `recurrenceDay` (1–31) e `recurrenceMonth` (1–12) |
| RN-005 | Dias inválidos no mês usam `clampDay` (ex.: 31 em fev → 28/29) |
| RN-006 | Income recorrente: limite por `recurrenceCount` ou `endDate`; `endDate >= date` |
| RN-007 | Fixed expense (teto): valor efetivo = `amount * (1 + abs(variationMargin) / 100)` |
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
| RN-026 | Parcela do mês (legado calendário): `installmentNumber = currentInstallment + monthsBetween(startDate, month)` |
| RN-026a | Parcela em cartão → fatura: data da cobrança até `closingDay` do mês → fatura desse mês; após fechamento → fatura do mês seguinte |
| RN-027 | Fatura restante (snapshot): `max(0, realAmount - cardOutflowsNoMês)` se status ≠ `PAGA` |

## Calendário (RN-050 – RN-065)

| ID | Regra |
|----|-------|
| RN-050 | Ordem de itens: income → fixed → installment (dinheiro) → misc → invoice |
| RN-051 | Calendário exibe: entradas, gastos fixos, vencimento de faturas, parcelamentos **CASH** e gastos avulsos (`Transaction` OUTFLOW sem `installmentId`) |
| RN-052 | Parcelamento CASH: data = cobrança da parcela (`chargeDateForInstallmentNumber`); ocultar parcela marcada paga em `InstallmentPayment` |
| RN-053 | Parcelamento CARD não aparece no calendário (compõe a fatura; vencimento no `card.dueDay`) |
| RN-054 | Fatura: due no `card.dueDay`; valor exibido = `invoiceEffectiveAmount` |
| RN-055 | Gasto fixo pago no mês não aparece no calendário (RN-008) |
| RN-056 | Dívidas e transações de parcelamento **não** aparecem no calendário |
| RN-057 | Totais do calendário (`periodTotals`) somam apenas dias do período financeiro atual (contendo a data de hoje) |
| RN-058 | Grade destaca visualmente os dias pertencentes ao período financeiro atual |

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

## Período financeiro e fluxo mensal (RN-120 – RN-125)

| ID | Regra |
|----|-------|
| RN-120 | Período financeiro: intervalo `[startDay do mês M, startDay−1 do mês M+1)` conforme `User.financialPeriodStartDay` (padrão 1) |
| RN-121 | Dias inválidos no período (ex.: 31 em fevereiro) usam `clampDay` — mesma regra de RN-005 |
| RN-122 | `expectedAmount` da fatura = soma de `amountPerInstallment` de parcelamentos `CARD` cuja cobrança cai no ciclo de faturamento `(month, year)` conforme `card.closingDay` |
| RN-123 | `realAmount` informado pelo usuário prevalece na projeção quando `realAmountOverridden = true`; recalcular só atualiza `expectedAmount` nesse caso |
| RN-124 | Gastos avulsos = `Transaction` com `installmentId IS NULL`; listagem via `GET /transactions?miscOnly=true` |
| RN-125 | Disponível avulsos = renda do período − fixos comprometidos − faturas (real ou esperado) − gastos avulsos já registrados; meta diária = restante ÷ dias do período |

Pagamentos de fixos (`FixedExpensePayment`) usam chave `(month, year)` do **início** do período financeiro atual, não do mês calendário.

Fixos com `isEmergencyReserve = true` aparecem como passo prioritário no checklist do dashboard (reserva de emergência).
