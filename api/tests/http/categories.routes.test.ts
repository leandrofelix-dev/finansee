import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createRouterTestApp,
  TEST_CATEGORY_ID,
  TEST_USER,
} from "../helpers/http-test-helpers.js";

const prismaMock = vi.hoisted(() => ({
  categoria: {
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

import { categoriesRouter } from "../../src/http/routes/v1/categories.routes.js";

const app = createRouterTestApp(categoriesRouter, "/api/v1/categories");

const categoryRecord = {
  id: TEST_CATEGORY_ID,
  usuarioId: TEST_USER.id,
  nome: "Alimentação",
  cor: "#10b981",
  icone: "CircleDollarSign",
  limiteMaximo: 900,
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("categories routes", () => {
  it("GET / lists categories with usage counts", async () => {
    prismaMock.categoria.findMany.mockResolvedValue([
      {
        ...categoryRecord,
        _count: {
          movimentacoes: 4,
          despesasFixas: 1,
          comprasParceladas: 2,
          dividas: 0,
        },
      },
    ]);

    const response = await request(app).get("/api/v1/categories");

    expect(response.status).toBe(200);
    expect(response.body.data[0].nome).toBe("Alimentação");
    expect(response.body.data[0].usoCount).toBe(7);
    expect(prismaMock.categoria.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        include: {
          _count: {
            select: {
              movimentacoes: true,
              despesasFixas: true,
              comprasParceladas: true,
              dividas: true,
            },
          },
        },
      })
    );
  });

  it("POST / creates category", async () => {
    prismaMock.categoria.create.mockResolvedValue(categoryRecord);

    const response = await request(app).post("/api/v1/categories").send({
      nome: "Alimentação",
      cor: "#10b981",
      icone: "CircleDollarSign",
      limiteMaximo: 900,
    });

    expect(response.status).toBe(201);
    expect(prismaMock.categoria.create).toHaveBeenCalled();
  });

  it("PUT /:id updates category", async () => {
    prismaMock.categoria.update.mockResolvedValue({ ...categoryRecord, nome: "Mercado" });

    const response = await request(app).put(`/api/v1/categories/${TEST_CATEGORY_ID}`).send({
      nome: "Mercado",
      cor: "#10b981",
      icone: "CircleDollarSign",
    });

    expect(response.status).toBe(200);
    expect(response.body.data.nome).toBe("Mercado");
  });

  it("DELETE /:id removes category", async () => {
    prismaMock.categoria.delete.mockResolvedValue(categoryRecord);

    const response = await request(app).delete(`/api/v1/categories/${TEST_CATEGORY_ID}`);

    expect(response.status).toBe(200);
    expect(response.body.data.success).toBe(true);
  });
});
