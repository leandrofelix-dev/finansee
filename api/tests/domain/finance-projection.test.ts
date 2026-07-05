import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildProjection } from "../../src/domain/finance/finance.js";

const prismaMock = vi.hoisted(() => ({
  entrada: { findMany: vi.fn().mockResolvedValue([]) },
  despesaFixa: { findMany: vi.fn().mockResolvedValue([]) },
  compraParcelada: { findMany: vi.fn().mockResolvedValue([]) },
  movimentacao: { findMany: vi.fn().mockResolvedValue([]) },
  divida: { findMany: vi.fn().mockResolvedValue([]) },
  faturaCartao: { findMany: vi.fn().mockResolvedValue([]) },
  categoria: { findMany: vi.fn().mockResolvedValue([]) },
}));

vi.mock("../../src/infrastructure/prisma/client.js", () => ({
  prisma: prismaMock,
}));

vi.mock("../../src/domain/user/preferences.js", () => ({
  getUserFinancialPeriod: vi.fn().mockResolvedValue({
    period: { start: new Date("2026-06-01"), end: new Date("2026-06-30") },
    label: "Jun/2026",
    paymentKey: { month: 6, year: 2026 },
    startDay: 1,
  }),
}));

describe("buildProjection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects target dates in the past", async () => {
    const reference = new Date("2026-06-15");
    const target = new Date("2026-06-01");

    await expect(buildProjection("user-1", target, reference)).rejects.toThrow(
      "Target date must be today or in the future"
    );
  });

  it("returns balance points for future target date", async () => {
    const reference = new Date("2026-06-15T12:00:00");
    const target = new Date("2026-06-17T12:00:00");

    const result = await buildProjection("user-1", target, reference);

    expect(result.points.length).toBeGreaterThanOrEqual(1);
    expect(typeof result.points[0].balance).toBe("number");
  });
});
