import { describe, expect, it } from "vitest";
import { dashboardReferenceDateForOffset, referenceDateInsidePeriod } from "@/lib/financial-period-navigation";

describe("financial-period-navigation", () => {
  it("builds a reference date inside the shifted period", () => {
    expect(referenceDateInsidePeriod("2026-06-12", 1)).toBe("2026-07-13");
    expect(dashboardReferenceDateForOffset(0, "2026-06-12")).toBeUndefined();
    expect(dashboardReferenceDateForOffset(1, "2026-06-12")).toBe("2026-07-13");
  });
});
