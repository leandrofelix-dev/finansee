import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  assertNonNegativeBalance,
  createPatrimonyMovement,
  getPatrimonyBalance,
  getReserveEvolution,
  movementDelta,
  migrateLegacyReservePositions,
} from "../../src/domain/patrimony/patrimony-movements.js";

const prismaMock = vi.hoisted(() => ({
  movimentoPatrimonial: {
    findMany: vi.fn(),
    findFirst: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  posicaoPatrimonial: {
    findMany: vi.fn(),
    findFirst: vi.fn(),
    update: vi.fn(),
  },
}));

vi.mock("../../src/infrastructure/prisma/client.js", () => ({
  prisma: prismaMock,
}));

describe("patrimony movements", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calculates movement deltas", () => {
    expect(movementDelta("APORTE", 100)).toBe(100);
    expect(movementDelta("AJUSTE_INICIAL", 100)).toBe(100);
    expect(movementDelta("RETIRADA", 100)).toBe(-100);
  });

  it("rejects negative balance", () => {
    expect(() => assertNonNegativeBalance(-1)).toThrow("negativo");
  });

  it("sums balance from movements", async () => {
    prismaMock.movimentoPatrimonial.findMany.mockResolvedValue([
      { tipo: "APORTE", valor: 500 },
      { tipo: "RETIRADA", valor: 100 },
    ]);

    await expect(getPatrimonyBalance("user-1", "RESERVA_EMERGENCIA")).resolves.toBe(400);
  });

  it("blocks retirada above balance", async () => {
    prismaMock.movimentoPatrimonial.findMany.mockResolvedValue([{ tipo: "APORTE", valor: 100 }]);

    await expect(
      createPatrimonyMovement("user-1", {
        escopo: "RESERVA_EMERGENCIA",
        tipo: "RETIRADA",
        valor: 200,
        data: new Date("2026-07-01"),
        descricao: "Teste",
      })
    ).rejects.toThrow("negativo");
  });

  it("builds monthly evolution points", async () => {
    prismaMock.movimentoPatrimonial.findMany
      .mockResolvedValueOnce([
        { tipo: "APORTE", valor: 1000, data: new Date("2026-05-15") },
        { tipo: "APORTE", valor: 500, data: new Date("2026-06-10") },
      ])
      .mockResolvedValueOnce([
        { tipo: "APORTE", valor: 1000, data: new Date("2026-05-15") },
        { tipo: "APORTE", valor: 500, data: new Date("2026-06-10") },
      ]);

    const result = await getReserveEvolution("user-1", 3);

    expect(result.pontos).toHaveLength(3);
    expect(result.saldoAtual).toBe(1500);
  });

  it("migrates legacy reserve position into movement", async () => {
    prismaMock.posicaoPatrimonial.findFirst.mockResolvedValue({
      id: "pos-1",
      descricao: "Nubank",
      valor: 3000,
      tipo: "RESERVA_EMERGENCIA",
    });
    prismaMock.movimentoPatrimonial.findFirst.mockResolvedValue(null);
    prismaMock.movimentoPatrimonial.create.mockResolvedValue({ id: "mov-1" });
    prismaMock.posicaoPatrimonial.update.mockResolvedValue({ id: "pos-1", valor: 0 });

    const migrated = await migrateLegacyReservePositions("user-1", [
      { posicaoId: "pos-1", data: new Date("2026-01-15") },
    ]);

    expect(migrated).toHaveLength(1);
    expect(prismaMock.movimentoPatrimonial.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          tipo: "AJUSTE_INICIAL",
          valor: expect.anything(),
          posicaoPatrimonialId: "pos-1",
        }),
      })
    );
  });
});
