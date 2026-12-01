import { chargeDateForInstallmentNumber, invoiceMonthYearForChargeDate } from "@finances/shared-types";
import { parseLocalDate } from "@/lib/form-dates";
import { moneyAmount } from "@/lib/money";
import type { CompraParcelada, Fatura, Movimentacao } from "@/types/domain";

export type InvoiceLineKind = "avista" | "parcelamento";

export type InvoiceLineSource =
  | { resource: "transactions"; id: string }
  | { resource: "installments"; id: string };

export type InvoiceLineItem = {
  id: string;
  date: Date;
  description: string;
  kind: InvoiceLineKind;
  kindLabel: string;
  amount: number;
  source: InvoiceLineSource;
};

export type InvoiceComposition = {
  items: InvoiceLineItem[];
  cash: number;
  installments: number;
  total: number;
  cashPercent: number;
  installmentPercent: number;
};

function roundMoney(amount: number) {
  return Math.round(amount * 100) / 100;
}

export function buildInvoiceComposition(
  invoice: Fatura,
  installments: CompraParcelada[],
  transactions: Movimentacao[]
): InvoiceComposition {
  const items: InvoiceLineItem[] = [];

  for (const transaction of transactions) {
    if (
      transaction.tipo !== "SAIDA" ||
      transaction.compraParceladaId ||
      transaction.cartaoId !== invoice.cartaoId
    ) {
      continue;
    }

    const date = parseLocalDate(transaction.data);
    if (!date) {
      continue;
    }

    const billing = invoiceMonthYearForChargeDate(date, invoice.cartao.diaFechamento);
    if (billing.month !== invoice.mes || billing.year !== invoice.ano) {
      continue;
    }

    items.push({
      id: `tx-${transaction.id}`,
      date,
      description: transaction.descricao,
      kind: "avista",
      kindLabel: "À vista",
      amount: moneyAmount(transaction.valor),
      source: { resource: "transactions", id: transaction.id },
    });
  }

  for (const installment of installments) {
    if (installment.formaPagamento !== "CARTAO" || installment.cartaoId !== invoice.cartaoId) {
      continue;
    }

    const start = parseLocalDate(installment.dataInicio);
    for (const parcel of installment.parcelas ?? []) {
      const linked =
        parcel.faturaCartaoId === invoice.id ||
        (!parcel.faturaCartaoId && parcel.mes === invoice.mes && parcel.ano === invoice.ano);
      if (!linked) {
        continue;
      }

      const date = start
        ? chargeDateForInstallmentNumber(start, installment.parcelaInicial, parcel.numero)
        : new Date(parcel.ano, parcel.mes - 1, 1);

      items.push({
        id: `parcel-${installment.id}-${parcel.numero}`,
        date,
        description: installment.descricao,
        kind: "parcelamento",
        kindLabel: `Parcela ${parcel.numero}/${installment.quantidadeParcelas}`,
        amount: moneyAmount(installment.valorParcela),
        source: { resource: "installments", id: installment.id },
      });
    }
  }

  items.sort(
    (left, right) =>
      right.date.getTime() - left.date.getTime() ||
      left.description.localeCompare(right.description, "pt-BR")
  );

  const cash = roundMoney(items.filter((item) => item.kind === "avista").reduce((sum, item) => sum + item.amount, 0));
  const installmentTotal = roundMoney(
    items.filter((item) => item.kind === "parcelamento").reduce((sum, item) => sum + item.amount, 0)
  );
  const total = roundMoney(cash + installmentTotal);
  const cashPercent = total > 0 ? Math.round((cash / total) * 100) : 0;
  const installmentPercent = total > 0 ? 100 - cashPercent : 0;

  return {
    items,
    cash,
    installments: installmentTotal,
    total,
    cashPercent,
    installmentPercent,
  };
}
