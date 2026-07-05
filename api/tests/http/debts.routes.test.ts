import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createRouterTestApp,
  TEST_CATEGORY_ID,
  TEST_DEBT_ID,
  TEST_USER,
} from "../helpers/http-test-helpers.js";

const prismaMock = vi.hoisted(() => ({
  divida: {
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    findFirst: vi.fn(),
    delete: vi.fn(),
  },
  pagamentoDivida: {
    upsert: vi.fn(),
  },
  usuario: {
    findUnique: vi.fn(),
  },
}));

vi.mock("../../src/infrastructure/auth/session.js", () => ({
  getSessionUser: vi.fn().mockResolvedValue(TEST_USER),
}));

vi.mock("../../src/infrastructure/prisma/client.js", () => ({
  prisma: prismaMock,
}));

import { debtsRouter } from "../../src/http/routes/v1/debts.routes.js";

const app = createRouterTestApp(debtsRouter, "/api/v1/debts");

const debtRecord = {
  id: TEST_DEBT_ID,
  usuarioId: TEST_USER.id,
  descricao: "Aluguel",
  valor: 1800,
  recorrente: true,
  data: new Date("2026-01-01"),
  diaVencimento: 5,
  categoriaId: TEST_CATEGORY_ID,
  dataFim: null,
  pago: false,
  categoria: { id: TEST_CATEGORY_ID, nome: "Moradia" },
  pagamentos: [],
};

beforeEach(() => {
  vi.clearAllMocks();
  prismaMock.usuario.findUnique.mockResolvedValue({ financialPeriodStartDay: 1 });
});

describe("debts routes", () => {
  it("GET / returns user debts", async () => {
    prismaMock.divida.findMany.mockResolvedValue([debtRecord]);

    const response = await request(app).get("/api/v1/debts");

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].descricao).toBe("Aluguel");
  });

  it("POST / creates isolated debt", async () => {
    prismaMock.divida.create.mockResolvedValue({
      ...debtRecord,
      recorrente: false,
      pago: false,
    });

    const response = await request(app).post("/api/v1/debts").send({
      descricao: "Empréstimo",
      valor: 500,
      recorrente: false,
      data: "2026-06-15",
      pago: false,
    });

    expect(response.status).toBe(201);
    expect(response.body.data.descricao).toBe("Aluguel");
    expect(prismaMock.divida.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          usuarioId: TEST_USER.id,
          descricao: "Empréstimo",
          recorrente: false,
          pago: false,
        }),
      })
    );
  });

  it("PUT /:id updates debt", async () => {
    prismaMock.divida.update.mockResolvedValue({
      ...debtRecord,
      valor: 1900,
    });

    const response = await request(app).put(`/api/v1/debts/${TEST_DEBT_ID}`).send({
      descricao: "Aluguel",
      valor: 1900,
      recorrente: true,
      data: "2026-01-01",
      diaVencimento: 5,
      categoriaId: TEST_CATEGORY_ID,
    });

    expect(response.status).toBe(200);
    expect(response.body.data.valor).toBe(1900);
  });

  it("PUT /:id/payments upserts recurring debt payment", async () => {
    prismaMock.divida.findFirst.mockResolvedValue(debtRecord);
    prismaMock.pagamentoDivida.upsert.mockResolvedValue({
      id: "pay-1",
      dividaId: TEST_DEBT_ID,
      mes: 6,
      ano: 2026,
      pago: true,
      pagoEm: new Date("2026-06-05"),
    });

    const response = await request(app).put(`/api/v1/debts/${TEST_DEBT_ID}/payments`).send({
      pago: true,
      mes: 6,
      ano: 2026,
    });

    expect(response.status).toBe(200);
    expect(response.body.data.pago).toBe(true);
    expect(prismaMock.pagamentoDivida.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({
          dividaId: TEST_DEBT_ID,
          mes: 6,
          ano: 2026,
          pago: true,
        }),
      })
    );
  });

  it("PUT /:id/payments rejects non-recurring debts", async () => {
    prismaMock.divida.findFirst.mockResolvedValue({
      ...debtRecord,
      recorrente: false,
    });

    const response = await request(app).put(`/api/v1/debts/${TEST_DEBT_ID}/payments`).send({
      pago: true,
      mes: 6,
      ano: 2026,
    });

    expect(response.status).toBe(400);
    expect(response.body.title).toBe("Only recurring debts support period payments");
  });

  it("DELETE /:id removes debt", async () => {
    prismaMock.divida.delete.mockResolvedValue(debtRecord);

    const response = await request(app).delete(`/api/v1/debts/${TEST_DEBT_ID}`);

    expect(response.status).toBe(200);
    expect(response.body.data.success).toBe(true);
  });
});
