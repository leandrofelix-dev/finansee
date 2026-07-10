import { MomentoNotificacao } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const prismaMock = vi.hoisted(() => ({
  entrada: { findMany: vi.fn() },
  despesaFixa: { findMany: vi.fn() },
  compraParcelada: { findMany: vi.fn() },
  faturaCartao: { findMany: vi.fn() },
  divida: { findMany: vi.fn() },
  notificacao: {
    createMany: vi.fn(),
    findMany: vi.fn(),
    count: vi.fn(),
    findFirst: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
  },
  inscricaoPush: {
    findMany: vi.fn(),
    upsert: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
    findFirst: vi.fn(),
  },
}));

const getUserFinancialPeriod = vi.hoisted(() =>
  vi.fn().mockImplementation((_userId: string, referenceDate: Date) => {
    const month = referenceDate.getMonth() + 1;
    const year = referenceDate.getFullYear();
    return Promise.resolve({
      period: {
        start: new Date(year, month - 1, 1),
        end: new Date(year, month, 0, 23, 59, 59),
      },
      label: `${month}/${year}`,
      paymentKey: { month, year },
      startDay: 1,
    });
  })
);

vi.mock("../../src/infrastructure/prisma/client.js", () => ({
  prisma: prismaMock,
}));

vi.mock("../../src/domain/user/preferences.js", () => ({
  getUserFinancialPeriod,
}));

import {
  collectNotificationCandidates,
  notificationTestUtils,
  syncNotifications,
} from "../../src/domain/notification/index.js";

const USER_ID = "user-1";

beforeEach(() => {
  vi.clearAllMocks();
  prismaMock.entrada.findMany.mockResolvedValue([]);
  prismaMock.despesaFixa.findMany.mockResolvedValue([]);
  prismaMock.compraParcelada.findMany.mockResolvedValue([]);
  prismaMock.faturaCartao.findMany.mockResolvedValue([]);
  prismaMock.divida.findMany.mockResolvedValue([]);
  prismaMock.notificacao.createMany.mockResolvedValue({ count: 0 });
  prismaMock.notificacao.findMany.mockResolvedValue([]);
  prismaMock.inscricaoPush.findMany.mockResolvedValue([]);
});

describe("notification copy helpers", () => {
  it("formats payment messages for D-1 and D0", () => {
    expect(notificationTestUtils.paymentCopy(MomentoNotificacao.ANTECIPADO, "Aluguel", 1200).mensagem).toBe(
      "Pagamento amanhã: Aluguel — R$\u00a01.200,00"
    );
    expect(notificationTestUtils.paymentCopy(MomentoNotificacao.NO_DIA, "Aluguel", 1200).mensagem).toBe(
      "Vence hoje: Aluguel — R$\u00a01.200,00"
    );
  });

  it("formats receipt message for D0 only", () => {
    expect(notificationTestUtils.receiptCopy("Salário", 5000).mensagem).toBe(
      "Recebimento hoje: Salário — R$\u00a05.000,00"
    );
  });
});

describe("collectNotificationCandidates", () => {
  it("creates NO_DIA for fixed expense due today and ANTECIPADO for tomorrow", async () => {
    const today = new Date(2026, 6, 10, 12, 0, 0, 0);
    prismaMock.despesaFixa.findMany.mockResolvedValue([
      {
        id: "fix-today",
        descricao: "Aluguel",
        valor: 1800,
        margemVariacao: 0,
        diaVencimento: 10,
        tipoRecorrencia: "MENSAL",
        diaRecorrencia: 10,
        mesRecorrencia: null,
        dataInicio: new Date(2026, 0, 10),
        dataFim: null,
        ativo: true,
        pagamentos: [],
      },
      {
        id: "fix-tomorrow",
        descricao: "Internet",
        valor: 100,
        margemVariacao: 0,
        diaVencimento: 11,
        tipoRecorrencia: "MENSAL",
        diaRecorrencia: 11,
        mesRecorrencia: null,
        dataInicio: new Date(2026, 0, 11),
        dataFim: null,
        ativo: true,
        pagamentos: [],
      },
    ]);

    const candidates = await collectNotificationCandidates(USER_ID, today);

    expect(candidates).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          recursoId: "fix-today",
          momento: MomentoNotificacao.NO_DIA,
          tipo: "PAGAMENTO",
        }),
        expect.objectContaining({
          recursoId: "fix-tomorrow",
          momento: MomentoNotificacao.ANTECIPADO,
          tipo: "PAGAMENTO",
        }),
      ])
    );
    expect(candidates.filter((item) => item.recursoId === "fix-tomorrow")).toHaveLength(1);
  });

  it("notifies income only on the day itself, not the day before", async () => {
    const today = new Date(2026, 6, 10, 12, 0, 0, 0);
    prismaMock.entrada.findMany.mockResolvedValue([
      {
        id: "income-today",
        descricao: "Salário",
        valor: 5000,
        recorrente: false,
        tipoRecorrencia: "NENHUMA",
        diaRecorrencia: null,
        mesRecorrencia: null,
        data: new Date(2026, 6, 10, 12, 0, 0, 0),
        dataFim: null,
      },
      {
        id: "income-tomorrow",
        descricao: "Freelance",
        valor: 800,
        recorrente: false,
        tipoRecorrencia: "NENHUMA",
        diaRecorrencia: null,
        mesRecorrencia: null,
        data: new Date(2026, 6, 11, 12, 0, 0, 0),
        dataFim: null,
      },
    ]);

    const candidates = await collectNotificationCandidates(USER_ID, today);

    expect(candidates.filter((item) => item.tipo === "RECEBIMENTO")).toEqual([
      expect.objectContaining({
        recursoId: "income-today",
        momento: MomentoNotificacao.NO_DIA,
      }),
    ]);
  });

  it("skips paid fixed expenses", async () => {
    const today = new Date(2026, 6, 10, 12, 0, 0, 0);
    prismaMock.despesaFixa.findMany.mockResolvedValue([
      {
        id: "fix-paid",
        descricao: "Aluguel",
        valor: 1800,
        margemVariacao: 0,
        diaVencimento: 10,
        tipoRecorrencia: "MENSAL",
        diaRecorrencia: 10,
        mesRecorrencia: null,
        dataInicio: new Date(2026, 0, 10),
        dataFim: null,
        ativo: true,
        pagamentos: [{ pago: true, mes: 7, ano: 2026 }],
      },
    ]);

    const candidates = await collectNotificationCandidates(USER_ID, today);
    expect(candidates.filter((item) => item.recursoTipo === "fixed_expense")).toHaveLength(0);
  });

  it("skips paid isolated debts", async () => {
    const today = new Date(2026, 6, 10, 12, 0, 0, 0);
    prismaMock.divida.findMany.mockResolvedValue([
      {
        id: "debt-1",
        descricao: "Empréstimo",
        valor: 200,
        recorrente: false,
        data: new Date(2026, 6, 10, 12, 0, 0, 0),
        dataFim: null,
        diaVencimento: null,
        pago: true,
        pagamentos: [],
      },
    ]);

    const candidates = await collectNotificationCandidates(USER_ID, today);
    expect(candidates.filter((item) => item.recursoTipo === "debt")).toHaveLength(0);
  });
});

describe("syncNotifications", () => {
  it("upserts with skipDuplicates to preserve read state", async () => {
    const today = new Date(2026, 6, 10, 12, 0, 0, 0);
    prismaMock.despesaFixa.findMany.mockResolvedValue([
      {
        id: "fix-today",
        descricao: "Aluguel",
        valor: 1800,
        margemVariacao: 0,
        diaVencimento: 10,
        tipoRecorrencia: "MENSAL",
        diaRecorrencia: 10,
        mesRecorrencia: null,
        dataInicio: new Date(2026, 0, 10),
        dataFim: null,
        ativo: true,
        pagamentos: [],
      },
    ]);
    prismaMock.notificacao.createMany.mockResolvedValue({ count: 1 });

    const result = await syncNotifications(USER_ID, today);

    expect(prismaMock.notificacao.createMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skipDuplicates: true,
        data: expect.arrayContaining([
          expect.objectContaining({
            usuarioId: USER_ID,
            recursoId: "fix-today",
            momento: MomentoNotificacao.NO_DIA,
          }),
        ]),
      })
    );
    expect(result.created).toBe(1);
  });
});
