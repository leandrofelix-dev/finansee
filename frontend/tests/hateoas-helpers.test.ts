import { describe, expect, it } from "vitest";
import {
  canItemDelete,
  canItemUpdate,
  canMarkFixedPayment,
  collectionAllowsCreate,
  debtPaymentLink,
  fixedExpensePaymentLink,
  installmentPaymentLink,
  itemAllowsDelete,
  itemAllowsUpdate,
  itemCrudLinks,
  linkWithQuery,
} from "@/lib/hateoas-helpers";
import type { Link } from "@/types/hateoas";

describe("itemCrudLinks", () => {
  it("builds update and delete links from collection self href", () => {
    const links = itemCrudLinks({ self: { href: "/api/v1/invoices" } }, "inv-1");

    expect(links.update).toEqual({ href: "/api/v1/invoices/inv-1", method: "PUT" });
    expect(links.delete).toEqual({ href: "/api/v1/invoices/inv-1", method: "DELETE" });
  });

  it("returns empty object when collection link is missing", () => {
    expect(itemCrudLinks(undefined, "inv-1")).toEqual({});
  });

  it("strips trailing slash from collection href", () => {
    const links = itemCrudLinks({ self: { href: "/api/v1/debts/" } }, "debt-1");
    expect(links.update?.href).toBe("/api/v1/debts/debt-1");
  });
});

describe("payment links", () => {
  it("builds installment, fixed expense and debt payment links", () => {
    expect(installmentPaymentLink("/api/v1/installments", "inst-1")).toEqual({
      href: "/api/v1/installments/inst-1/payments",
      method: "PUT",
    });
    expect(fixedExpensePaymentLink("/api/v1/fixed-expenses", "fix-1")).toEqual({
      href: "/api/v1/fixed-expenses/fix-1/payments",
      method: "PUT",
    });
    expect(debtPaymentLink("/api/v1/debts", "debt-1")).toEqual({
      href: "/api/v1/debts/debt-1/payments",
      method: "PUT",
    });
  });

  it("returns null when collection href is missing", () => {
    expect(installmentPaymentLink(undefined, "inst-1")).toBeNull();
  });
});

describe("linkWithQuery", () => {
  it("appends query params to link href", () => {
    const link: Link = { href: "/api/v1/invoices", method: "GET" };
    expect(linkWithQuery(link, { cardId: "card-1", status: "ABERTA" })).toEqual({
      href: "/api/v1/invoices?cardId=card-1&status=ABERTA",
      method: "GET",
    });
  });
});

describe("item permissions", () => {
  it("blocks update/delete for paid debts and paid invoices", () => {
    expect(canItemUpdate("debts", { pago: true })).toBe(false);
    expect(canItemDelete("debts", { pago: true })).toBe(false);
    expect(canItemDelete("invoices", { status: "PAGA" })).toBe(false);
    expect(canItemUpdate("invoices", { status: "PAGA" })).toBe(true);
  });

  it("checks collection create/update/delete affordances", () => {
    const collectionLinks = {
      self: { href: "/api/v1/cards" },
      create: { href: "/api/v1/cards", method: "POST" as const },
    };

    expect(collectionAllowsCreate(collectionLinks)).toBe(true);
    expect(
      itemAllowsUpdate("cards", { id: "card-1" }, collectionLinks)
    ).toBe(true);
    expect(
      itemAllowsDelete("invoices", { id: "inv-1", status: "PAGA" }, collectionLinks)
    ).toBe(false);
  });

  it("allows fixed expense payment only when active", () => {
    expect(canMarkFixedPayment({ ativo: true })).toBe(true);
    expect(canMarkFixedPayment({ ativo: false })).toBe(false);
  });
});
