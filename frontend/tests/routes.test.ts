import { describe, expect, it } from "vitest";
import { hrefForInvoice, hrefForTab, isLinkActive, tabToHref } from "@/lib/navigation";

describe("navigation", () => {
  it("maps tabs to hrefs", () => {
    expect(tabToHref.overview).toBe("/");
    expect(tabToHref.debts).toBe("/debts");
    expect(hrefForTab("incomes")).toBe("/incomes");
  });

  it("builds invoice deep links", () => {
    expect(
      hrefForInvoice({ invoiceId: "inv-1", month: 3, year: 2026, cardId: "card-1" })
    ).toBe("/invoices?invoiceId=inv-1&month=3&year=2026&cardId=card-1");
  });

  it("detects active links", () => {
    expect(isLinkActive("/", "/")).toBe(true);
    expect(isLinkActive("/cards", "/")).toBe(false);
    expect(isLinkActive("/cards/edit", "/cards")).toBe(true);
    expect(isLinkActive("/installments/timeline", "/installments", true)).toBe(false);
    expect(isLinkActive("/installments", "/installments", true)).toBe(true);
  });
});
