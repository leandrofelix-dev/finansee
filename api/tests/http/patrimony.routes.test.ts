import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createRouterTestApp,
  TEST_PATRIMONY_ID,
  TEST_USER,
} from "../helpers/http-test-helpers.js";

const prismaMock = vi.hoisted(() => ({
  posicaoPatrimonial: {
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  movimentoPatrimonial: {
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock("../../src/infrastructure/auth/session.js", () => ({
  getSessionUser: vi.fn().mockResolvedValue(TEST_USER),
}));

vi.mock("../../src/infrastructure/prisma/client.js", () => ({
  prisma: prismaMock,
}));

vi.mock("../../src/domain/patrimony/patrimony-movements.js", () => ({
  listPatrimonyMovements: vi.fn().mockResolvedValue([]),
  getReserveEvolution: vi.fn().mockResolvedValue({ saldoAtual: 0, pontos: [] }),
  createPatrimonyMovement: vi.fn().mockResolvedValue({
    id: "mov-1",
    escopo: "RESERVA_EMERGENCIA",
    tipo: "APORTE",
    valor: 3650,
    data: new Date("2026-06-13"),
    descricao: "CDI/CDB",
  }),
  updatePatrimonyMovement: vi.fn(),
  deletePatrimonyMovement: vi.fn(),
}));

import { createPatrimonyMovement } from "../../src/domain/patrimony/patrimony-movements.js";
import { patrimonyRouter } from "../../src/http/routes/v1/patrimony.routes.js";

const createPatrimonyMovementMock = vi.mocked(createPatrimonyMovement);

const app = createRouterTestApp(patrimonyRouter, "/api/v1/patrimony");

const patrimonyRecord = {
  id: TEST_PATRIMONY_ID,
  usuarioId: TEST_USER.id,
  descricao: "Reserva",
  valor: 10000,
  tipo: "RESERVA_EMERGENCIA" as const,
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("patrimony routes", () => {
  it("GET / lists patrimony positions", async () => {
    prismaMock.posicaoPatrimonial.findMany.mockResolvedValue([patrimonyRecord]);

    const response = await request(app).get("/api/v1/patrimony");

    expect(response.status).toBe(200);
    expect(response.body.data[0].descricao).toBe("Reserva");
  });

  it("POST / creates investment position", async () => {
    prismaMock.posicaoPatrimonial.create.mockResolvedValue({
      ...patrimonyRecord,
      tipo: "OUTRO_INVESTIMENTO",
    });

    const response = await request(app).post("/api/v1/patrimony").send({
      descricao: "Tesouro Selic",
      valor: 10000,
      tipo: "OUTRO_INVESTIMENTO",
    });

    expect(response.status).toBe(201);
    expect(response.body.data.valor).toBe(10000);
  });

  it("POST / rejects reserve position creation", async () => {
    const response = await request(app).post("/api/v1/patrimony").send({
      descricao: "Reserva",
      valor: 10000,
      tipo: "RESERVA_EMERGENCIA",
    });

    expect(response.status).toBe(400);
  });

  it("POST /movements creates reserve movement", async () => {
    const response = await request(app).post("/api/v1/patrimony/movements").send({
      escopo: "RESERVA_EMERGENCIA",
      tipo: "APORTE",
      valor: 3650,
      data: "2026-06-13",
      descricao: "CDI/CDB",
    });

    expect(response.status).toBe(201);
    expect(createPatrimonyMovementMock).toHaveBeenCalledWith(
      TEST_USER.id,
      expect.objectContaining({
        tipo: "APORTE",
        valor: 3650,
        descricao: "CDI/CDB",
      })
    );
  });

  it("PUT /:id updates investment position", async () => {
    prismaMock.posicaoPatrimonial.update.mockResolvedValue({
      ...patrimonyRecord,
      tipo: "OUTRO_INVESTIMENTO",
      valor: 12000,
    });

    const response = await request(app).put(`/api/v1/patrimony/${TEST_PATRIMONY_ID}`).send({
      descricao: "Tesouro Selic",
      valor: 12000,
      tipo: "OUTRO_INVESTIMENTO",
    });

    expect(response.status).toBe(200);
    expect(response.body.data.valor).toBe(12000);
  });

  it("DELETE /:id removes patrimony position", async () => {
    prismaMock.posicaoPatrimonial.delete.mockResolvedValue(patrimonyRecord);

    const response = await request(app).delete(`/api/v1/patrimony/${TEST_PATRIMONY_ID}`);

    expect(response.status).toBe(200);
    expect(response.body.data.success).toBe(true);
  });
});
