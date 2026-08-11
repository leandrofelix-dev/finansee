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
| RN-021 | `balanceNow` = `incomeToDate + inflowTransactionsToDate - outflowToDate - fixedPaid - invoicePaidInPeriod` |
| RN-021a | `saidasAteHoje` (`outflowsToDate`) = `outflowToDate + fixedPaid + parcelas DINHEIRO pagas via PagamentoParcela + faturas PAGA do período` (sem duplicar movimentação da parcela inicial) |
| RN-021b | `saldoFimMes` / projeção = `spendableIncome + inflowTransactions − saidasPeriodo` (mesma base das saídas do período) |
| RN-022 | `healthyDailySpend` = `max(0, spendableIncome + inflowTransactions − saidasPeriodo) / daysRemaining` (saídas incluem faturas pagas e avulsos já registrados; meta diária recalcula conforme o gasto avulso e os dias que faltam) |
| RN-022a | `diasDoPeriodo` = dias corridos inclusivos entre início e fim do período financeiro, mínimo 1 |
| RN-023 | `daysRemaining` = dias até fim do período, mínimo 1 |
| RN-024 | Alocação: `target = limiteMaximo ?? 0` (meta em R$ por categoria; sem meta = 0) |
| RN-025 | `spent` por categoria = gastos diretos + fixos + parcelas + dívidas comprometidas |
| RN-026 | Parcela do mês (legado calendário): `installmentNumber = parcelaInicial + monthsBetween(dataInicio, month)` |
| RN-026a | Parcela em cartão → fatura: data da cobrança até `diaFechamento` do mês → fatura desse mês; após fechamento → fatura do mês seguinte |
| RN-027 | Fatura restante (projeção): `max(0, valorEfetivo - cardOutflowsNoPeríodo)` se status ≠ `PAGA`; valor efetivo = `valorReal` se manual, senão `valorEsperado ?? valorReal` |
| RN-027a | Fatura pertence ao período financeiro se a **data de vencimento** (`diaVencimento` no mês/ano da fatura) cair no intervalo do período |
| RN-027b | Total de saídas do período (`saidasPeriodo`) inclui o valor efetivo das faturas do período **mesmo se `PAGA`** |
| RN-027c | Faturas `PAGA` do período entram no saldo atual (`balanceNow`) e em `saidasAteHoje`, pois marcar como paga não gera `Movimentacao` |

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
| RN-123 | Valor da fatura é sempre editável; se editado manualmente (`valorRealManual = true`), `valorReal` prevalece na projeção. Reverter para gastos previstos limpa o override e volta a usar `valorEsperado`. Recalcular só atualiza `valorEsperado` quando há override manual |
| RN-124 | Gastos avulsos = `Movimentacao` com `compraParceladaId IS NULL`; listagem via `GET /transactions?miscOnly=true` |
| RN-125 | Disponível avulsos = renda do período − fixos comprometidos − faturas (real ou esperado) − gastos avulsos já registrados; meta diária = restante ÷ dias restantes do período |

Pagamentos de fixos (`PagamentoDespesaFixa`) usam chave `(mes, ano)` do **início** do período financeiro atual, não do mês calendário.

Fixos com `reservaEmergencia = true` aparecem como passo prioritário no checklist do dashboard (reserva de emergência).

## Parcelamento e faturas (RN-092 – RN-099)

| ID | Regra |
|----|-------|
| RN-092 | Ao criar/atualizar `CompraParcelada` `CARTAO`, executar `syncParcelasForInstallment` |
| RN-093 | Gerar uma `Parcela` por `numero` ∈ [1, `quantidadeParcelas`] com `dataCobranca` mensal a partir de `dataInicio`/`parcelaInicial` |
| RN-094 | `(mes, ano)` da parcela = `invoiceMonthYearForChargeDate` + `cartao.diaFechamento` (RN-026a) |
| RN-095 | `diaVencimento` identifica vencimento da fatura no calendário; **não** determina `(mes, ano)` da parcela |
| RN-096 | Compra no `diaFechamento` (inclusivo) → fatura do mês da cobrança |
| RN-097 | `dataInicio` ancora cobranças; parcela atual pode ser > 1 sem assumir pagamento na data da compra |
| RN-098 | Reduzir `quantidadeParcelas` remove parcelas com `numero` maior |
| RN-099 | Pagamento de parcela `CARTAO` reflete `FaturaCartao.status === PAGA`; `DINHEIRO` usa `PagamentoParcela` |

**Caso de uso — Regra 2 corrigida:** compra 06/01 com fechamento 5 cai na fatura de **fevereiro** (não março), igual a 28/01.

## Formulários, filtros e vínculos (RN-130 – RN-148)

| ID | Regra |
|----|-------|
| RN-130 | `cartaoId` obrigatório iff `formaPagamento === CARTAO`; filtro CardSelect só com `type=CARTAO` |
| RN-131 | `descricaoFormaPagamento` relevante para DINHEIRO; oculto para CARTAO |
| RN-132 | `parcelaInicial` ∈ [1, `quantidadeParcelas`] |
| RN-133 | Auto-cálculo de `parcelaInicial` só na criação |
| RN-134 | Dívida isolada: `diaVencimento` e `dataFim` ignorados (null) |
| RN-135 | Dívida isolada: `pago` no form; recorrente via `/payments` (RN-143) |
| RN-136 | `valorEsperado` derivado (RN-122); não editável |
| RN-137 | Identidade da fatura `(cartaoId, mes, ano)` imutável na edição |
| RN-138 | Marcar parcela paga na tabela só se `formaPagamento === DINHEIRO` |
| RN-139 | Filtro cartão em listagem de parcelamentos condicional a CARTAO |
| RN-140 | Parcela CARTAO: pagamento via fatura, não toggle por parcela |
| RN-141 | `valorParcela` derivado (RN-090); UI não envia valor divergente |
| RN-142 | Pagamento de fixo: chave período financeiro, não mês calendário |
| RN-143 | Dívida recorrente: `PUT …/payments` por período |
| RN-144 | Cadastro de fatura: upsert explícito se chave existe |
| RN-145 | Entrada: fim por count ou `dataFim` |
| RN-146 | Preferir `_actions` do item para mutações |
| RN-147 | Transação avulsa sem vínculo a cartão/parcelamento |
| RN-148 | Normalizers de submit por recurso (`form-utils.ts`) |

## Correções de domínio (RN-149 – RN-156)

| ID | Regra |
|----|-------|
| RN-149 | Snapshot/projeção: CARTAO só via fatura, não parcela avulsa |
| RN-150 | Charge date mensal com clamp de dia (RN-005) |
| RN-151 | Ownership de FKs em writes (RN-110) |
| RN-152 | `presentParcelsFromStored` usa mês da fatura vinculada |
| RN-153 | Calendário: fatura casada por `(mes, ano)` da fatura, não só `cartaoId` |
| RN-154 | Dívida recorrente paga via `PagamentoDivida` no snapshot |
| RN-155 | Última parcela absorve centavos remanescentes do arredondamento |
| RN-156 | Re-sync parcelas ao mudar `diaFechamento`/`cartaoId`; recalcular faturas do cartão antigo e novo |

## Notificações (RN-160 – RN-164)

| ID | Regra |
|----|-------|
| RN-160 | Sync sob demanda em `GET /notifications` e `GET /notifications/unread-count` (sem cron); upsert idempotente preserva `lida`/`dispensada` |
| RN-161 | Débitos (despesa fixa, fatura não paga, parcela DINHEIRO, dívida): notificar no **dia anterior** (`ANTECIPADO`) e no **dia do vencimento** (`NO_DIA`) |
| RN-162 | Recebimentos (`Entrada`): notificar **somente no dia** (`RECEBIMENTO` / `NO_DIA`) |
| RN-163 | Não gerar aviso se o item já estiver pago (fixo no período financeiro, fatura `PAGA`, parcela/`PagamentoParcela` pago, dívida paga) |
| RN-164 | Inbox: `lida` / `dispensada`; listagem padrão exclui dispensadas; badge conta não lidas ativas |
| RN-165 | Web Push: novas notificações criadas no sync disparam push para `InscricaoPush` do usuário (VAPID); 404/410 remove inscrição |
| RN-166 | Job periódico sincroniza usuários com inscrição push (intervalo `FINANSEE_PUSH_SYNC_INTERVAL_MS`) para alertas com o PWA fechado |
