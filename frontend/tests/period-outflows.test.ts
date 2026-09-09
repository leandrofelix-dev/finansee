import { describe, expect, it } from "vitest";

import { periodRangeFromAdvice } from "@/lib/income-receipts";
import {
  buildPeriodOutflowReceipts,
  groupPeriodOutflowReceipts,
  totalOutflowsForPeriod,
} from "@/lib/period-outflows";

describe("buildPeriodOutflowReceipts", () => {
  const period = periodRangeFromAdvice({
    inicio: "2026-06-12",
    fim: "2026-07-11",
  })!;

  it("lists fixed expenses, cash installments, debts, invoices and misc outflows", () => {
    const receipts = buildPeriodOutflowReceipts({
      fixedExpenses: [
        {
          id: "fix-1",
          descricao: "Aluguel",
          valor: 1500,
          margemVariacao: 0,
          diaVencimento: 10,
          tipoRecorrencia: "MENSAL",
          diaRecorrencia: 10,
          mesRecorrencia: null,
          categoriaId: "cat-1",
          categoria: { id: "cat-1", nome: "Moradia", cor: "#000", icone: "home" },
          dataInicio: "2024-01-10",
          dataFim: null,
          ativo: true,
        },
      ],
      installments: [
        {
          id: "inst-1",
          descricao: "Curso",
          valorTotal: 600,
          quantidadeParcelas: 3,
          parcelaInicial: 2,
          valorParcela: 200,
          dataInicio: "2026-05-15",
          formaPagamento: "DINHEIRO",
          categoriaId: "cat-2",
          categoria: { id: "cat-2", nome: "Educação", cor: "#111", icone: "book" },
        },
      ],
      debts: [
        {
          id: "debt-1",
          descricao: "Empréstimo",
          valor: 300,
          recorrente: false,
          data: "2026-06-20",
          pago: false,
        },
      ],
      invoices: [
        {
          id: "inv-1",
          cartaoId: "card-1",
          mes: 6,
          ano: 2026,
          valorReal: 1200,
          valorEsperado: 1200,
          valorRealManual: true,
          status: "ABERTA",
          cartao: {
            id: "card-1",
            nome: "Nubank",
            limite: 5000,
            diaFechamento: 5,
            diaVencimento: 12,
            cor: "#820ad1",
          },
        },
      ],
      transactions: [
        {
          id: "tx-1",
          descricao: "Mercado",
          valor: 150,
          tipo: "SAIDA",
          data: "2026-06-18",
        },
        {
          id: "tx-2",
          descricao: "Parcela paga",
          valor: 200,
          tipo: "SAIDA",
          data: "2026-06-18",
          compraParceladaId: "inst-1",
        },
        {
          id: "tx-3",
          descricao: "Compra cartão",
          valor: 80,
          tipo: "SAIDA",
          data: "2026-06-18",
          cartaoId: "card-1",
        },
      ],
      period,
      periodo: { inicio: "2026-06-12" },
    });

    expect(receipts.map((receipt) => receipt.kind)).toEqual(["fatura", "parcela", "avulso", "divida", "fixo"]);
    expect(receipts.find((receipt) => receipt.kind === "fixo")?.amount).toBe(1500);
    expect(receipts.find((receipt) => receipt.kind === "fixo")?.date.getMonth()).toBe(6);
    expect(receipts.find((receipt) => receipt.kind === "fixo")?.date.getDate()).toBe(10);
    expect(receipts.find((receipt) => receipt.kind === "parcela")?.detailLabel).toBe("Parcela 3/3");
    expect(receipts.find((receipt) => receipt.kind === "avulso")?.description).toBe("Mercado");
    expect(receipts.find((receipt) => receipt.kind === "avulso")?.href).toBe("/transactions");
    expect(receipts.find((receipt) => receipt.kind === "fatura")?.amount).toBe(1200);
    expect(receipts.find((receipt) => receipt.kind === "fatura")?.href).toContain("invoiceId=inv-1");
    expect(totalOutflowsForPeriod(receipts)).toBe(3350);
  });

  it("includes only invoices whose due date falls in the period", () => {
    const julyPeriod = periodRangeFromAdvice({
      inicio: "2026-07-12",
      fim: "2026-08-11",
    })!;

    const receipts = buildPeriodOutflowReceipts({
      fixedExpenses: [],
      installments: [],
      debts: [],
      invoices: [
        {
          id: "inv-jul",
          cartaoId: "card-1",
          mes: 7,
          ano: 2026,
          valorReal: 900,
          valorRealManual: true,
          status: "ABERTA",
          cartao: {
            id: "card-1",
            nome: "Nubank",
            limite: 5000,
            diaFechamento: 5,
            diaVencimento: 12,
            cor: "#820ad1",
          },
        },
        {
          id: "inv-aug",
          cartaoId: "card-1",
          mes: 8,
          ano: 2026,
          valorReal: 1100,
          valorRealManual: true,
          status: "ABERTA",
          cartao: {
            id: "card-1",
            nome: "Nubank",
            limite: 5000,
            diaFechamento: 5,
            diaVencimento: 12,
            cor: "#820ad1",
          },
        },
        {
          id: "inv-early-due",
          cartaoId: "card-2",
          mes: 8,
          ano: 2026,
          valorReal: 400,
          valorRealManual: true,
          status: "ABERTA",
          cartao: {
            id: "card-2",
            nome: "Inter",
            limite: 3000,
            diaFechamento: 25,
            diaVencimento: 5,
            cor: "#ff7a00",
          },
        },
      ],
      transactions: [],
      period: julyPeriod,
      periodo: { inicio: "2026-07-12" },
    });

    expect(receipts).toHaveLength(2);
    expect(receipts.map((receipt) => receipt.resourceId).sort()).toEqual(["inv-early-due", "inv-jul"]);
    expect(receipts.find((receipt) => receipt.resourceId === "inv-jul")?.amount).toBe(900);
    expect(receipts.find((receipt) => receipt.resourceId === "inv-early-due")?.amount).toBe(400);
  });

  it("counts monthly fixed expenses only once when period end is encoded as ISO", () => {
    const period = periodRangeFromAdvice({
      inicio: "2026-07-12T03:00:00.000Z",
      fim: "2026-08-12T02:59:59.999Z",
    })!;

    const receipts = buildPeriodOutflowReceipts({
      fixedExpenses: [
        {
          id: "fix-spotify",
          descricao: "Spotify",
          valor: 40.9,
          margemVariacao: 0,
          diaVencimento: 12,
          tipoRecorrencia: "MENSAL",
          diaRecorrencia: 12,
          mesRecorrencia: null,
          categoriaId: "cat-1",
          categoria: { id: "cat-1", nome: "Lazer", cor: "#000", icone: "music" },
          dataInicio: "2024-01-12",
          dataFim: null,
          ativo: true,
        },
      ],
      installments: [],
      debts: [],
      invoices: [],
      transactions: [],
      period,
      periodo: { inicio: "2026-07-12" },
    });

    expect(receipts).toHaveLength(1);
    expect(receipts[0]?.date.getMonth()).toBe(6);
    expect(receipts[0]?.date.getDate()).toBe(12);
  });

  it("includes paid invoices in the period breakdown with their bill amount", () => {
    const julyPeriod = periodRangeFromAdvice({
      inicio: "2026-07-12",
      fim: "2026-08-11",
    })!;

    const receipts = buildPeriodOutflowReceipts({
      fixedExpenses: [],
      installments: [],
      debts: [],
      invoices: [
        {
          id: "inv-paid",
          cartaoId: "card-1",
          mes: 7,
          ano: 2026,
          valorReal: 746.25,
          valorEsperado: 696.25,
          valorRealManual: true,
          status: "PAGA",
          cartao: {
            id: "card-1",
            nome: "Mercado Pago",
            limite: 5000,
            diaFechamento: 11,
            diaVencimento: 16,
            cor: "#00bcd4",
          },
        },
      ],
      transactions: [],
      period: julyPeriod,
      periodo: { inicio: "2026-07-12" },
    });

    expect(receipts).toHaveLength(1);
    expect(receipts[0]?.kind).toBe("fatura");
    expect(receipts[0]?.amount).toBe(746.25);
    expect(receipts[0]?.paid).toBe(true);
    expect(receipts[0]?.detailLabel).toBe("Fatura 07/2026");
  });

  it("includes planned monthly aportes as cash outflows without treating them as fixed expenses", () => {
    const receipts = buildPeriodOutflowReceipts({
      fixedExpenses: [],
      installments: [],
      debts: [],
      invoices: [],
      transactions: [],
      period,
      plannedReserveContribution: 400,
      plannedInvestmentContribution: 1_500,
    });

    expect(receipts).toEqual([
      expect.objectContaining({
        description: "Aporte da reserva de emergência",
        amount: 400,
        kind: "aporte",
        href: "/patrimony?view=reserve",
      }),
      expect.objectContaining({
        description: "Aporte de investimentos",
        amount: 1_500,
        kind: "aporte",
        href: "/patrimony?view=investments",
      }),
    ]);
    expect(totalOutflowsForPeriod(receipts)).toBe(1_900);
  });
});

describe("groupPeriodOutflowReceipts", () => {
  it("groups receipts by type in display order", () => {
    const sections = groupPeriodOutflowReceipts([
      {
        description: "Nubank",
        date: new Date(2026, 6, 12),
        amount: 500,
        kind: "fatura",
        detailLabel: "Fatura 07/2026",
        paid: false,
        resourceId: "inv-1",
        href: "/invoices?invoiceId=inv-1&month=7&year=2026",
      },
      {
        description: "Mercado",
        date: new Date(2026, 6, 15),
        amount: 480,
        kind: "fixo",
        paid: true,
        resourceId: "fix-1",
        href: "/fixed",
      },
      {
        description: "RTX",
        date: new Date(2026, 6, 12),
        amount: 300,
        kind: "parcela",
        detailLabel: "Parcela 2/7",
        paid: false,
        resourceId: "inst-1",
        href: "/installments",
      },
    ]);

    expect(sections.map((section) => section.kind)).toEqual(["fixo", "parcela", "fatura"]);
    expect(sections[0]?.total).toBe(480);
    expect(sections[1]?.title).toBe("Parcelamentos");
  });

  it("includes one-off reserve aportes in period outflows", () => {
    const september = periodRangeFromAdvice({
      inicio: "2026-09-01",
      fim: "2026-09-30",
    })!;

    const receipts = buildPeriodOutflowReceipts({
      fixedExpenses: [
        {
          id: "plan-1",
          descricao: "Aportes mensais",
          valor: 200,
          margemVariacao: 0,
          diaVencimento: 5,
          tipoRecorrencia: "MENSAL",
          diaRecorrencia: 5,
          mesRecorrencia: null,
          categoriaId: "cat-r",
          categoria: { id: "cat-r", nome: "Reserva", cor: "#0f0", icone: "piggy" },
          dataInicio: "2026-01-01",
          dataFim: null,
          ativo: true,
          reservaEmergencia: true,
        },
      ],
      installments: [],
      debts: [],
      invoices: [],
      transactions: [],
      reserveMovements: [
        {
          id: "mov-1",
          escopo: "RESERVA_EMERGENCIA",
          tipo: "APORTE",
          valor: 777,
          data: "2026-09-10",
          descricao: "QA Aporte Debit Probe 777",
        },
      ],
      period: september,
      periodo: { inicio: "2026-09-01" },
    });

    expect(totalOutflowsForPeriod(receipts)).toBe(977);
    expect(receipts.some((receipt) => receipt.kind === "aporte" && receipt.amount === 777)).toBe(true);
  });

  it("drops paid monthly reserve plan when a one-off aporte already liquidated it", () => {
    const september = periodRangeFromAdvice({
      inicio: "2026-09-01",
      fim: "2026-09-30",
    })!;

    const receipts = buildPeriodOutflowReceipts({
      fixedExpenses: [
        {
          id: "plan-1",
          descricao: "Aportes mensais",
          valor: 200,
          margemVariacao: 0,
          diaVencimento: 5,
          tipoRecorrencia: "MENSAL",
          diaRecorrencia: 5,
          mesRecorrencia: null,
          categoriaId: "cat-r",
          categoria: { id: "cat-r", nome: "Reserva", cor: "#0f0", icone: "piggy" },
          dataInicio: "2026-01-01",
          dataFim: null,
          ativo: true,
          reservaEmergencia: true,
          pagamentos: [{ id: "p1", pago: true, mes: 9, ano: 2026 }],
        },
      ],
      installments: [],
      debts: [],
      invoices: [],
      transactions: [],
      reserveMovements: [
        {
          id: "mov-1",
          escopo: "RESERVA_EMERGENCIA",
          tipo: "APORTE",
          valor: 777,
          data: "2026-09-10",
          descricao: "QA Aporte",
        },
      ],
      period: september,
      periodo: { inicio: "2026-09-01" },
    });

    expect(totalOutflowsForPeriod(receipts)).toBe(777);
    expect(receipts.some((receipt) => receipt.kind === "fixo")).toBe(false);
  });
});
