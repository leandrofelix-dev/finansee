import "../../src/config/load-root-env.js";
import { prisma } from "../../src/infrastructure/prisma/client.js";

const TOLERANCE = 0.01;

const TABLE_COUNTS = [
  { label: "usuario", count: () => prisma.usuario.count() },
  { label: "categoria", count: () => prisma.categoria.count() },
  { label: "cartao", count: () => prisma.cartao.count() },
  { label: "entrada", count: () => prisma.entrada.count() },
  { label: "despesa_fixa", count: () => prisma.despesaFixa.count() },
  { label: "pagamento_despesa_fixa", count: () => prisma.pagamentoDespesaFixa.count() },
  { label: "divida", count: () => prisma.divida.count() },
  { label: "compra_parcelada", count: () => prisma.compraParcelada.count() },
  { label: "pagamento_parcela", count: () => prisma.pagamentoParcela.count() },
  { label: "parcela", count: () => prisma.parcela.count() },
  { label: "fatura_cartao", count: () => prisma.faturaCartao.count() },
  { label: "movimentacao", count: () => prisma.movimentacao.count() },
] as const;

type FaturaMismatch = {
  faturaId: string;
  cartaoId: string;
  mes: number;
  ano: number;
  valorEsperado: number;
  somaParcelas: number;
  diff: number;
};

function decimalToNumber(value: { toString(): string }) {
  return Number.parseFloat(value.toString());
}

function withinTolerance(expected: number, actual: number) {
  return Math.abs(expected - actual) <= TOLERANCE;
}

async function countTables() {
  const counts: Record<string, number> = {};

  for (const table of TABLE_COUNTS) {
    counts[table.label] = await table.count();
  }

  return counts;
}

async function verifyFaturaParity(): Promise<FaturaMismatch[]> {
  const faturas = await prisma.faturaCartao.findMany({
    where: { valorEsperado: { not: null } },
    select: {
      id: true,
      cartaoId: true,
      mes: true,
      ano: true,
      valorEsperado: true,
    },
  });

  const parcelas = await prisma.parcela.findMany({
    where: {
      faturaCartaoId: { not: null },
      compraParcelada: { formaPagamento: "CARTAO" },
    },
    select: {
      faturaCartaoId: true,
      valor: true,
    },
  });

  const sumByFatura = new Map<string, number>();
  for (const parcela of parcelas) {
    if (!parcela.faturaCartaoId) continue;
    const current = sumByFatura.get(parcela.faturaCartaoId) ?? 0;
    sumByFatura.set(parcela.faturaCartaoId, current + decimalToNumber(parcela.valor));
  }

  const mismatches: FaturaMismatch[] = [];

  for (const fatura of faturas) {
    const expected = fatura.valorEsperado ?? 0;
    const actual = sumByFatura.get(fatura.id) ?? 0;

    if (!withinTolerance(expected, actual)) {
      mismatches.push({
        faturaId: fatura.id,
        cartaoId: fatura.cartaoId,
        mes: fatura.mes,
        ano: fatura.ano,
        valorEsperado: expected,
        somaParcelas: actual,
        diff: actual - expected,
      });
    }
  }

  return mismatches;
}

async function main() {
  const counts = await countTables();
  const mismatches = await verifyFaturaParity();

  const report = {
    counts,
    faturaParity: {
      checked: counts.fatura_cartao,
      mismatches: mismatches.length,
      tolerance: TOLERANCE,
      details: mismatches,
    },
    ok: mismatches.length === 0,
  };

  console.log(JSON.stringify(report, null, 2));

  if (!report.ok) {
    process.exitCode = 1;
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
