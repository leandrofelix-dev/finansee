import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  assertNonNegativeBalance,
  createPatrimonyMovement,
  getPatrimonyBalance,
  getReserveEvolution,
  movementDelta,
} from "../../src/domain/patrimony/patrimony-movements.js";

const prismaMock = vi.hoisted(() => ({
  movimentoPatrimonial: {
    findMany: vi.fn(),
    findFirst: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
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

  it("builds evolution points per movement", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 6, 6, 12, 0, 0));

    prismaMock.movimentoPatrimonial.findMany
      .mockResolvedValueOnce([
        { tipo: "APORTE", valor: 1000, data: new Date("2026-05-15"), descricao: "Salário" },
        { tipo: "APORTE", valor: 500, data: new Date("2026-06-10"), descricao: "Extra" },
      ])
      .mockResolvedValueOnce([
        { tipo: "APORTE", valor: 1000, data: new Date("2026-05-15"), descricao: "Salário" },
        { tipo: "APORTE", valor: 500, data: new Date("2026-06-10"), descricao: "Extra" },
      ]);

    const result = await getReserveEvolution("user-1", 12);

    expect(result.pontos[0]?.mes).toMatch(/jul\.? de 25/i);
    expect(result.pontos.some((point) => point.label === "Salário" && point.saldo === 1000)).toBe(true);
    expect(result.pontos.some((point) => point.label === "Extra" && point.saldo === 1500)).toBe(true);
    expect(result.saldoAtual).toBe(1500);

    vi.useRealTimers();
  });
});
