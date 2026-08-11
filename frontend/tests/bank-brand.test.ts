import { describe, expect, it } from "vitest";

import { resolveBankBrandSlug } from "@/lib/bank-brand";
import { getBankIconSvg } from "@/lib/bank-icons";

describe("resolveBankBrandSlug", () => {
  it("matches common brazilian bank names", () => {
    expect(resolveBankBrandSlug("Nubank")).toBe("nubank");
    expect(resolveBankBrandSlug("Cartão Itaú")).toBe("itau");
    expect(resolveBankBrandSlug("Santander Free")).toBe("santander");
    expect(resolveBankBrandSlug("BB")).toBe("bancodobrasil");
    expect(resolveBankBrandSlug("Banco do Brasil")).toBe("bancodobrasil");
    expect(resolveBankBrandSlug("C6 Bank")).toBe("c6bank");
    expect(resolveBankBrandSlug("XP")).toBe("xp");
    expect(resolveBankBrandSlug("Mercado Pago")).toBe("mercadopago");
    expect(resolveBankBrandSlug("Mercado Livre")).toBe("mercadopago");
  });

  it("returns null for unknown cards", () => {
    expect(resolveBankBrandSlug("Cartão Genérico")).toBeNull();
    expect(resolveBankBrandSlug("")).toBeNull();
  });
});

describe("getBankIconSvg", () => {
  it("keeps background rect dimensions while sizing the root svg", () => {
    const svg = getBankIconSvg("picpay");

    expect(svg).toMatch(/<svg[^>]*width="100%"[^>]*height="100%"/);
    expect(svg).toMatch(/<rect[^>]*width="100"[^>]*height="100"/);
  });
});
