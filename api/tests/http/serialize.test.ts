import { Prisma } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { serialize } from "../../src/http/utils/helpers.js";

describe("serialize", () => {
  it("converts Prisma Decimal fields to numbers", () => {
    const result = serialize({
      valor: new Prisma.Decimal("200200.50"),
      nested: {
        valorParcela: new Prisma.Decimal("1500.25"),
      },
    });

    expect(result).toEqual({
      valor: 200200.5,
      nested: {
        valorParcela: 1500.25,
      },
    });
    expect(typeof result.valor).toBe("number");
  });

  it("serializes dates to ISO strings", () => {
    const date = new Date("2026-06-05T12:00:00.000Z");
    expect(serialize({ data: date })).toEqual({ data: date.toISOString() });
  });
});
