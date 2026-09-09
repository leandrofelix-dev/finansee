import { describe, expect, it } from "vitest";

import { buildExpenseCategorySlices } from "@/lib/expense-category-slices";
import { buildPeriodOutflowReceipts, totalOutflowsForPeriod } from "@/lib/period-outflows";
import { periodRangeFromAdvice } from "@/lib/income-receipts";

describe("dashboard saídas aggregation alignment", () => {
  const period = periodRangeFromAdvice({
    inicio: "2026-09-01",
    fim: "2026-09-30",
  })!;

  it("does not treat card purchases as avulsos when they belong to invoices", () => {
    const receipts = buildPeriodOutflowReceipts({
      fixedExpenses: [],
      installments: [
        {
          id: "inst-card",
          descricao: "QA Card Purchase",
          valorTotal: 1500,
          quantidadeParcelas: 3,
          parcelaInicial: 1,
          valorParcela: 500,
          dataInicio: "2026-09-05",
          formaPagamento: "CARTAO",
          cartaoId: "card-1",
          categoriaId: "cat-1",
          categoria: { id: "cat-1", nome: "Compras", cor: "#111", icone: "bag" },
        },
      ],
      debts: [],
      invoices: [
        {
          id: "inv-1",
          cartaoId: "card-1",
          mes: 9,
          ano: 2026,
          valorReal: 500,
          valorEsperado: 500,
          valorRealManual: false,
          status: "ABERTA",
          cartao: {
            id: "card-1",
            nome: "QA Card",
            limite: 5500,
            diaFechamento: 1,
            diaVencimento: 15,
            cor: "#820ad1",
          },
        },
      ],
      transactions: [
        {
          id: "tx-card",
          descricao: "QA Card Purchase",
          valor: 500,
          tipo: "SAIDA",
          data: "2026-09-05",
          cartaoId: "card-1",
        },
      ],
      period,
      periodo: { inicio: "2026-09-01" },
    });

    expect(receipts.filter((receipt) => receipt.kind === "avulso")).toHaveLength(0);
    expect(receipts.filter((receipt) => receipt.kind === "parcela")).toHaveLength(0);
    expect(totalOutflowsForPeriod(receipts)).toBe(500);
  });

  it("labels reserve monthly plans instead of leaving Sem categoria orphans", () => {
    const receipts = buildPeriodOutflowReceipts({
      fixedExpenses: [
        {
          id: "reserve-plan",
          descricao: "Aportes mensais",
          valor: 200,
          margemVariacao: 0,
          diaVencimento: 5,
          tipoRecorrencia: "MENSAL",
          diaRecorrencia: 5,
          mesRecorrencia: null,
          categoriaId: "",
          dataInicio: "2026-01-01",
          dataFim: null,
          ativo: true,
          reservaEmergencia: true,
        } as never,
      ],
      installments: [],
      debts: [],
      invoices: [],
      transactions: [],
      period,
      periodo: { inicio: "2026-09-01" },
    });

    const slices = buildExpenseCategorySlices(receipts);
    expect(slices.some((slice) => slice.nome === "Sem categoria")).toBe(false);
    expect(slices.some((slice) => slice.nome === "Aportes mensais" && slice.gasto === 200)).toBe(true);
  });
});
