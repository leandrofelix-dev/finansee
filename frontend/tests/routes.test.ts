import { describe, expect, it } from "vitest";
import { hrefForTab, isLinkActive, tabToHref } from "@/lib/navigation";

describe("navigation", () => {
  it("maps tabs to hrefs", () => {
    expect(tabToHref.overview).toBe("/");
    expect(tabToHref.debts).toBe("/debts");
    expect(hrefForTab("incomes")).toBe("/incomes");
  });

  it("detects active links", () => {
    expect(isLinkActive("/", "/")).toBe(true);
    expect(isLinkActive("/cards", "/")).toBe(false);
    expect(isLinkActive("/cards/edit", "/cards")).toBe(true);
  });
});
