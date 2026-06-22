# Regras de Negócio

Documento **fonte da verdade** para LLMs. Cada regra tem ID único. Implementação em `src/domain/finance/`.

## Recorrência (RN-001 – RN-015)

| ID | Regra |
|----|-------|
| RN-001 | Tipos válidos: `SEMANAL`, `QUINZENAL`, `MENSAL`, `ANUAL`, `NENHUMA` |
| RN-002 | `SEMANAL`: `diaRecorrencia` deve ser 0–6 (domingo–sábado) |
| RN-003 | `QUINZENAL`/`MENSAL`: `diaRecorrencia` deve ser 1–31 |
| RN-004 | `ANUAL`: exige `diaRecorrencia` (1–31) e `mesRecorrencia` (1–12) |
| RN-005 | Dias inválidos no mês usam `clampDay` (ex.: 31 em fev → 28/29) |
| RN-006 | Entrada recorrente: limite por `quantidadeRecorrencias` ou `dataFim`; `dataFim >= data` |
| RN-007 | Despesa fixa (teto): valor efetivo = `valor * (1 + abs(margemVariacao) / 100)` |
| RN-008 | Despesa fixa paga no mês não aparece no calendário |

## Snapshot financeiro (RN-020 – RN-040)

| ID | Regra |
|----|-------|
| RN-020 | `spendableIncome` = soma das ocorrências de entrada no mês |
| RN-021 | `balanceNow` = `incomeToDate + inflowTransactionsToDate - outflowToDate - fixedPaid` |
| RN-022 | `healthyDailySpend` = `(spendableIncome - fixedRemaining - remainingInstallment - debtProjected - invoiceProjected - nonInstallmentOutflow + inflowTransactions) / daysRemaining` |
| RN-023 | `daysRemaining` = dias até fim do mês, mínimo 1 |
| RN-024 | Alocação: `target = limiteMaximo ?? (percentualAlocacao * spendableIncome / 100)` |
| RN-025 | `spent` por categoria = gastos diretos + fixos + parcelas + dívidas comprometidas |
| RN-026 | Parcela do mês (legado calendário): `installmentNumber = parcelaInicial + monthsBetween(dataInicio, month)` |
| RN-026a | Parcela em cartão → fatura: data da cobrança até `diaFechamento` do mês → fatura desse mês; após fechamento → fatura do mês seguinte |
| RN-027 | Fatura restante (snapshot): `max(0, valorReal - cardOutflowsNoMês)` se status ≠ `PAGA` |

## Calendário (RN-050 – RN-065)

| ID | Regra |
|----|-------|
| RN-050 | Ordem de itens: income → fixed → installment (dinheiro) → misc → invoice |
| RN-051 | Calendário exibe: entradas, gastos fixos, vencimento de faturas, parcelamentos **DINHEIRO** e gastos avulsos (`Movimentacao` SAIDA sem `compraParceladaId`) |
| RN-052 | Parcelamento DINHEIRO: data = cobrança da parcela (`chargeDateForInstallmentNumber`); ocultar parcela marcada paga em `PagamentoParcela` |
| RN-053 | Parcelamento CARTAO não aparece no calendário (compõe a fatura; vencimento no `cartao.diaVencimento`) |
| RN-054 | Fatura: due no `cartao.diaVencimento`; valor exibido = `invoiceEffectiveAmount` |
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
| RN-090 | `valorParcela = valorTotal / quantidadeParcelas` |
| RN-091 | Ao criar parcelamento DINHEIRO: gera movimentação SAIDA na `dataInicio` para parcela atual |

## Faturas (RN-100 – RN-105)

| ID | Regra |
|----|-------|
| RN-100 | Status: `ABERTA` → `FECHADA` → `PAGA` |
| RN-101 | Upsert por `(cartaoId, mes, ano)` |

## Autorização (RN-110)

| ID | Regra |
|----|-------|
| RN-110 | Todo recurso filtrado por `usuarioId`; retornar 404 se não pertencer ao usuário autenticado |

## Período financeiro e fluxo mensal (RN-120 – RN-125)

| ID | Regra |
|----|-------|
| RN-120 | Período financeiro: intervalo `[startDay do mês M, startDay−1 do mês M+1)` conforme `Usuario.financialPeriodStartDay` (padrão 1) |
| RN-121 | Dias inválidos no período (ex.: 31 em fevereiro) usam `clampDay` — mesma regra de RN-005 |
| RN-122 | `valorEsperado` da fatura = soma de `valorParcela` de parcelamentos `CARTAO` cuja cobrança cai no ciclo de faturamento `(mes, ano)` conforme `cartao.diaFechamento` |
| RN-123 | `valorReal` informado pelo usuário prevalece na projeção quando `valorRealManual = true`; recalcular só atualiza `valorEsperado` nesse caso |
| RN-124 | Gastos avulsos = `Movimentacao` com `compraParceladaId IS NULL`; listagem via `GET /transactions?miscOnly=true` |
| RN-125 | Disponível avulsos = renda do período − fixos comprometidos − faturas (real ou esperado) − gastos avulsos já registrados; meta diária = restante ÷ dias do período |

Pagamentos de fixos (`PagamentoDespesaFixa`) usam chave `(mes, ano)` do **início** do período financeiro atual, não do mês calendário.

Fixos com `reservaEmergencia = true` aparecem como passo prioritário no checklist do dashboard (reserva de emergência).
