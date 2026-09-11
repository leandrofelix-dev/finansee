import { formatMonthYear } from "@/lib/format";
import { moneyAmount } from "@/lib/money";
import type { Fatura } from "@/types/domain";

export type InvoiceEvolutionPoint = {
  key: string;
  mes: string;
  mesNumero: number;
  ano: number;
  total: number;
  esperado: number;
  count: number;
};

export function invoiceEffectiveAmount(invoice: Fatura) {
  if (invoice.valorRealManual) {
    return moneyAmount(invoice.valorReal);
  }

  return moneyAmount(invoice.valorEsperado ?? invoice.valorReal);
}

export function invoiceExpectedAmount(invoice: Fatura) {
  return moneyAmount(invoice.valorEsperado ?? invoice.valorReal);
}

export function buildInvoiceEvolutionPoints(
  invoices: Fatura[],
  {
    cartaoId,
  }: {
    cartaoId?: string;
  } = {}
): InvoiceEvolutionPoint[] {
  const filtered = cartaoId
    ? invoices.filter((invoice) => invoice.cartaoId === cartaoId)
    : invoices;

  const byMonth = new Map<string, InvoiceEvolutionPoint>();

  for (const invoice of filtered) {
    const key = `${invoice.ano}-${String(invoice.mes).padStart(2, "0")}`;
    const current = byMonth.get(key);
    const total = invoiceEffectiveAmount(invoice);
    const esperado = invoiceExpectedAmount(invoice);

    if (current) {
      current.total += total;
      current.esperado += esperado;
      current.count += 1;
      continue;
    }

    byMonth.set(key, {
      key,
      mes: formatMonthYear(invoice.mes, invoice.ano),
      mesNumero: invoice.mes,
      ano: invoice.ano,
      total,
      esperado,
      count: 1,
    });
  }

  const points = [...byMonth.values()].sort(
    (left, right) => left.ano - right.ano || left.mesNumero - right.mesNumero
  );

  // Skip leading empty months so the chart starts when invoice values began.
  const firstActiveIndex = points.findIndex((point) => point.total > 0 || point.esperado > 0);
  if (firstActiveIndex < 0) {
    return [];
  }

  return points.slice(firstActiveIndex);
}
