-- PT-BR domain rename: tables, columns, enums (preserves data)

-- New enums
CREATE TYPE "StatusFatura" AS ENUM ('ABERTA', 'FECHADA', 'PAGA');
CREATE TYPE "FormaPagamento" AS ENUM ('DINHEIRO', 'CARTAO');
CREATE TYPE "TipoRecorrencia" AS ENUM ('NENHUMA', 'SEMANAL', 'QUINZENAL', 'MENSAL', 'ANUAL');
CREATE TYPE "TipoMovimentacao" AS ENUM ('ENTRADA', 'SAIDA');

-- Rename tables
ALTER TABLE "Category" RENAME TO "categoria";
ALTER TABLE "Card" RENAME TO "cartao";
ALTER TABLE "CardInvoice" RENAME TO "fatura_cartao";
ALTER TABLE "Income" RENAME TO "entrada";
ALTER TABLE "FixedExpense" RENAME TO "despesa_fixa";
ALTER TABLE "FixedExpensePayment" RENAME TO "pagamento_despesa_fixa";
ALTER TABLE "Debt" RENAME TO "divida";
ALTER TABLE "Installment" RENAME TO "compra_parcelada";
ALTER TABLE "InstallmentPayment" RENAME TO "pagamento_parcela";
ALTER TABLE "Transaction" RENAME TO "movimentacao";

-- categoria columns
ALTER TABLE "categoria" RENAME COLUMN "name" TO "nome";
ALTER TABLE "categoria" RENAME COLUMN "color" TO "cor";
ALTER TABLE "categoria" RENAME COLUMN "icon" TO "icone";
ALTER TABLE "categoria" RENAME COLUMN "allocationPercentage" TO "percentual_alocacao";
ALTER TABLE "categoria" RENAME COLUMN "maxLimit" TO "limite_maximo";
ALTER TABLE "categoria" RENAME COLUMN "userId" TO "usuario_id";
ALTER TABLE "categoria" RENAME COLUMN "createdAt" TO "criado_em";
ALTER TABLE "categoria" RENAME COLUMN "updatedAt" TO "atualizado_em";

-- cartao columns
ALTER TABLE "cartao" RENAME COLUMN "name" TO "nome";
ALTER TABLE "cartao" RENAME COLUMN "limit" TO "limite";
ALTER TABLE "cartao" RENAME COLUMN "closingDay" TO "dia_fechamento";
ALTER TABLE "cartao" RENAME COLUMN "dueDay" TO "dia_vencimento";
ALTER TABLE "cartao" RENAME COLUMN "color" TO "cor";
ALTER TABLE "cartao" RENAME COLUMN "userId" TO "usuario_id";
ALTER TABLE "cartao" RENAME COLUMN "createdAt" TO "criado_em";
ALTER TABLE "cartao" RENAME COLUMN "updatedAt" TO "atualizado_em";

-- fatura_cartao columns
ALTER TABLE "fatura_cartao" RENAME COLUMN "cardId" TO "cartao_id";
ALTER TABLE "fatura_cartao" RENAME COLUMN "userId" TO "usuario_id";
ALTER TABLE "fatura_cartao" RENAME COLUMN "month" TO "mes";
ALTER TABLE "fatura_cartao" RENAME COLUMN "year" TO "ano";
ALTER TABLE "fatura_cartao" RENAME COLUMN "realAmount" TO "valor_real";
ALTER TABLE "fatura_cartao" RENAME COLUMN "expectedAmount" TO "valor_esperado";
ALTER TABLE "fatura_cartao" RENAME COLUMN "realAmountOverridden" TO "valor_real_manual";
ALTER TABLE "fatura_cartao" RENAME COLUMN "expectedAmountUpdatedAt" TO "valor_esperado_atualizado_em";
ALTER TABLE "fatura_cartao" RENAME COLUMN "createdAt" TO "criado_em";
ALTER TABLE "fatura_cartao" RENAME COLUMN "updatedAt" TO "atualizado_em";

-- entrada columns
ALTER TABLE "entrada" RENAME COLUMN "description" TO "descricao";
ALTER TABLE "entrada" RENAME COLUMN "notes" TO "observacoes";
ALTER TABLE "entrada" RENAME COLUMN "amount" TO "valor";
ALTER TABLE "entrada" RENAME COLUMN "isRecurring" TO "recorrente";
ALTER TABLE "entrada" RENAME COLUMN "recurrenceType" TO "tipo_recorrencia";
ALTER TABLE "entrada" RENAME COLUMN "recurrenceDay" TO "dia_recorrencia";
ALTER TABLE "entrada" RENAME COLUMN "recurrenceMonth" TO "mes_recorrencia";
ALTER TABLE "entrada" RENAME COLUMN "date" TO "data";
ALTER TABLE "entrada" RENAME COLUMN "endDate" TO "data_fim";
ALTER TABLE "entrada" RENAME COLUMN "recurrenceCount" TO "quantidade_recorrencias";
ALTER TABLE "entrada" RENAME COLUMN "userId" TO "usuario_id";
ALTER TABLE "entrada" RENAME COLUMN "createdAt" TO "criado_em";
ALTER TABLE "entrada" RENAME COLUMN "updatedAt" TO "atualizado_em";

-- despesa_fixa columns
ALTER TABLE "despesa_fixa" RENAME COLUMN "description" TO "descricao";
ALTER TABLE "despesa_fixa" RENAME COLUMN "amount" TO "valor";
ALTER TABLE "despesa_fixa" RENAME COLUMN "variationMargin" TO "margem_variacao";
ALTER TABLE "despesa_fixa" RENAME COLUMN "dueDay" TO "dia_vencimento";
ALTER TABLE "despesa_fixa" RENAME COLUMN "recurrenceType" TO "tipo_recorrencia";
ALTER TABLE "despesa_fixa" RENAME COLUMN "recurrenceDay" TO "dia_recorrencia";
ALTER TABLE "despesa_fixa" RENAME COLUMN "recurrenceMonth" TO "mes_recorrencia";
ALTER TABLE "despesa_fixa" RENAME COLUMN "categoryId" TO "categoria_id";
ALTER TABLE "despesa_fixa" RENAME COLUMN "startDate" TO "data_inicio";
ALTER TABLE "despesa_fixa" RENAME COLUMN "endDate" TO "data_fim";
ALTER TABLE "despesa_fixa" RENAME COLUMN "isActive" TO "ativo";
ALTER TABLE "despesa_fixa" RENAME COLUMN "isEmergencyReserve" TO "reserva_emergencia";
ALTER TABLE "despesa_fixa" RENAME COLUMN "userId" TO "usuario_id";
ALTER TABLE "despesa_fixa" RENAME COLUMN "createdAt" TO "criado_em";
ALTER TABLE "despesa_fixa" RENAME COLUMN "updatedAt" TO "atualizado_em";

-- pagamento_despesa_fixa columns
ALTER TABLE "pagamento_despesa_fixa" RENAME COLUMN "fixedExpenseId" TO "despesa_fixa_id";
ALTER TABLE "pagamento_despesa_fixa" RENAME COLUMN "month" TO "mes";
ALTER TABLE "pagamento_despesa_fixa" RENAME COLUMN "year" TO "ano";
ALTER TABLE "pagamento_despesa_fixa" RENAME COLUMN "isPaid" TO "pago";
ALTER TABLE "pagamento_despesa_fixa" RENAME COLUMN "paidAt" TO "pago_em";
ALTER TABLE "pagamento_despesa_fixa" RENAME COLUMN "createdAt" TO "criado_em";
ALTER TABLE "pagamento_despesa_fixa" RENAME COLUMN "updatedAt" TO "atualizado_em";

-- divida columns
ALTER TABLE "divida" RENAME COLUMN "description" TO "descricao";
ALTER TABLE "divida" RENAME COLUMN "amount" TO "valor";
ALTER TABLE "divida" RENAME COLUMN "isRecurring" TO "recorrente";
ALTER TABLE "divida" RENAME COLUMN "date" TO "data";
ALTER TABLE "divida" RENAME COLUMN "dueDay" TO "dia_vencimento";
ALTER TABLE "divida" RENAME COLUMN "categoryId" TO "categoria_id";
ALTER TABLE "divida" RENAME COLUMN "endDate" TO "data_fim";
ALTER TABLE "divida" RENAME COLUMN "isPaid" TO "pago";
ALTER TABLE "divida" RENAME COLUMN "userId" TO "usuario_id";
ALTER TABLE "divida" RENAME COLUMN "createdAt" TO "criado_em";
ALTER TABLE "divida" RENAME COLUMN "updatedAt" TO "atualizado_em";

-- compra_parcelada columns
ALTER TABLE "compra_parcelada" RENAME COLUMN "description" TO "descricao";
ALTER TABLE "compra_parcelada" RENAME COLUMN "totalAmount" TO "valor_total";
ALTER TABLE "compra_parcelada" RENAME COLUMN "totalInstallments" TO "quantidade_parcelas";
ALTER TABLE "compra_parcelada" RENAME COLUMN "currentInstallment" TO "parcela_inicial";
ALTER TABLE "compra_parcelada" RENAME COLUMN "amountPerInstallment" TO "valor_parcela";
ALTER TABLE "compra_parcelada" RENAME COLUMN "startDate" TO "data_inicio";
ALTER TABLE "compra_parcelada" RENAME COLUMN "paymentMethod" TO "forma_pagamento";
ALTER TABLE "compra_parcelada" RENAME COLUMN "paymentMethodDescription" TO "descricao_forma_pagamento";
ALTER TABLE "compra_parcelada" RENAME COLUMN "cardId" TO "cartao_id";
ALTER TABLE "compra_parcelada" RENAME COLUMN "categoryId" TO "categoria_id";
ALTER TABLE "compra_parcelada" RENAME COLUMN "userId" TO "usuario_id";
ALTER TABLE "compra_parcelada" RENAME COLUMN "createdAt" TO "criado_em";
ALTER TABLE "compra_parcelada" RENAME COLUMN "updatedAt" TO "atualizado_em";

-- pagamento_parcela columns
ALTER TABLE "pagamento_parcela" RENAME COLUMN "installmentId" TO "compra_parcelada_id";
ALTER TABLE "pagamento_parcela" RENAME COLUMN "installmentNumber" TO "numero_parcela";
ALTER TABLE "pagamento_parcela" RENAME COLUMN "isPaid" TO "pago";
ALTER TABLE "pagamento_parcela" RENAME COLUMN "paidAt" TO "pago_em";
ALTER TABLE "pagamento_parcela" RENAME COLUMN "createdAt" TO "criado_em";
ALTER TABLE "pagamento_parcela" RENAME COLUMN "updatedAt" TO "atualizado_em";

-- parcela columns
ALTER TABLE "parcela" RENAME COLUMN "installmentId" TO "compra_parcelada_id";
ALTER TABLE "parcela" RENAME COLUMN "dataCobranca" TO "data_cobranca";
ALTER TABLE "parcela" RENAME COLUMN "cardInvoiceId" TO "fatura_cartao_id";
ALTER TABLE "parcela" RENAME COLUMN "pagoEm" TO "pago_em";
ALTER TABLE "parcela" RENAME COLUMN "criadoEm" TO "criado_em";
ALTER TABLE "parcela" RENAME COLUMN "atualizadoEm" TO "atualizado_em";

-- movimentacao columns
ALTER TABLE "movimentacao" RENAME COLUMN "description" TO "descricao";
ALTER TABLE "movimentacao" RENAME COLUMN "amount" TO "valor";
ALTER TABLE "movimentacao" RENAME COLUMN "date" TO "data";
ALTER TABLE "movimentacao" RENAME COLUMN "type" TO "tipo";
ALTER TABLE "movimentacao" RENAME COLUMN "categoryId" TO "categoria_id";
ALTER TABLE "movimentacao" RENAME COLUMN "cardId" TO "cartao_id";
ALTER TABLE "movimentacao" RENAME COLUMN "installmentId" TO "compra_parcelada_id";
ALTER TABLE "movimentacao" RENAME COLUMN "userId" TO "usuario_id";
ALTER TABLE "movimentacao" RENAME COLUMN "createdAt" TO "criado_em";
ALTER TABLE "movimentacao" RENAME COLUMN "updatedAt" TO "atualizado_em";

-- Convert recurrence strings to TipoRecorrencia
ALTER TABLE "entrada" ALTER COLUMN "tipo_recorrencia" DROP DEFAULT;
ALTER TABLE "entrada" ALTER COLUMN "tipo_recorrencia" TYPE "TipoRecorrencia" USING (
  CASE "tipo_recorrencia"
    WHEN 'NONE' THEN 'NENHUMA'::"TipoRecorrencia"
    WHEN 'WEEKLY' THEN 'SEMANAL'::"TipoRecorrencia"
    WHEN 'BIWEEKLY' THEN 'QUINZENAL'::"TipoRecorrencia"
    WHEN 'MONTHLY' THEN 'MENSAL'::"TipoRecorrencia"
    WHEN 'YEARLY' THEN 'ANUAL'::"TipoRecorrencia"
    ELSE 'NENHUMA'::"TipoRecorrencia"
  END
);
ALTER TABLE "entrada" ALTER COLUMN "tipo_recorrencia" SET DEFAULT 'NENHUMA';

ALTER TABLE "despesa_fixa" ALTER COLUMN "tipo_recorrencia" DROP DEFAULT;
ALTER TABLE "despesa_fixa" ALTER COLUMN "tipo_recorrencia" TYPE "TipoRecorrencia" USING (
  CASE "tipo_recorrencia"
    WHEN 'NONE' THEN 'NENHUMA'::"TipoRecorrencia"
    WHEN 'WEEKLY' THEN 'SEMANAL'::"TipoRecorrencia"
    WHEN 'BIWEEKLY' THEN 'QUINZENAL'::"TipoRecorrencia"
    WHEN 'MONTHLY' THEN 'MENSAL'::"TipoRecorrencia"
    WHEN 'YEARLY' THEN 'ANUAL'::"TipoRecorrencia"
    ELSE 'MENSAL'::"TipoRecorrencia"
  END
);
ALTER TABLE "despesa_fixa" ALTER COLUMN "tipo_recorrencia" SET DEFAULT 'MENSAL';

-- Convert forma_pagamento PaymentMethod -> FormaPagamento
ALTER TABLE "compra_parcelada" ALTER COLUMN "forma_pagamento" DROP DEFAULT;
ALTER TABLE "compra_parcelada" ALTER COLUMN "forma_pagamento" TYPE "FormaPagamento" USING (
  CASE "forma_pagamento"::text
    WHEN 'CASH' THEN 'DINHEIRO'::"FormaPagamento"
    WHEN 'CARD' THEN 'CARTAO'::"FormaPagamento"
    ELSE 'CARTAO'::"FormaPagamento"
  END
);
ALTER TABLE "compra_parcelada" ALTER COLUMN "forma_pagamento" SET DEFAULT 'CARTAO';

-- Convert movimentacao tipo
ALTER TABLE "movimentacao" ALTER COLUMN "tipo" TYPE "TipoMovimentacao" USING (
  CASE "tipo"
    WHEN 'INFLOW' THEN 'ENTRADA'::"TipoMovimentacao"
    WHEN 'OUTFLOW' THEN 'SAIDA'::"TipoMovimentacao"
    ELSE 'SAIDA'::"TipoMovimentacao"
  END
);

-- Convert fatura_cartao status
ALTER TABLE "fatura_cartao" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "fatura_cartao" ALTER COLUMN "status" TYPE "StatusFatura" USING ("status"::text::"StatusFatura");
ALTER TABLE "fatura_cartao" ALTER COLUMN "status" SET DEFAULT 'ABERTA';

-- Drop old enums
DROP TYPE "InvoiceStatus";
DROP TYPE "PaymentMethod";
