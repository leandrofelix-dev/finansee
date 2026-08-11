export type BankBrandSlug =
  | "nubank"
  | "itau"
  | "santander"
  | "bradesco"
  | "bancodobrasil"
  | "inter"
  | "c6bank"
  | "caixa"
  | "xp"
  | "picpay"
  | "neon"
  | "original"
  | "next"
  | "digio"
  | "pagbank"
  | "safra"
  | "sicoob"
  | "sicredi"
  | "mercadopago";

type BankBrandRule = {
  slug: BankBrandSlug;
  match: RegExp;
};

const BANK_BRAND_RULES: BankBrandRule[] = [
  { slug: "nubank", match: /\bnu\b|nubank|roxinho/i },
  { slug: "itau", match: /ita[uú]|itau/i },
  { slug: "santander", match: /santander/i },
  { slug: "bradesco", match: /bradesco/i },
  { slug: "bancodobrasil", match: /\bbb\b|banco\s*do\s*brasil|bancodobrasil/i },
  { slug: "inter", match: /\binter\b|banco\s*inter/i },
  { slug: "c6bank", match: /\bc6\b|c6\s*bank/i },
  { slug: "caixa", match: /caixa|cef/i },
  { slug: "xp", match: /\bxp\b|xp\s*investimentos/i },
  { slug: "picpay", match: /picpay|pic\s*pay/i },
  { slug: "neon", match: /\bneon\b/i },
  { slug: "original", match: /original/i },
  { slug: "next", match: /\bnext\b/i },
  { slug: "digio", match: /digio/i },
  { slug: "pagbank", match: /pagbank|pagseguro|pag\s*bank/i },
  { slug: "safra", match: /safra/i },
  { slug: "sicoob", match: /sicoob/i },
  { slug: "sicredi", match: /sicredi/i },
  {
    slug: "mercadopago",
    match: /mercado\s*pago|mercado\s*livre|mercadolivre|mercadolibre|mercadopago|\bmp\b/i,
  },
];

export function resolveBankBrandSlug(name?: string | null): BankBrandSlug | null {
  const normalized = name?.trim();
  if (!normalized) {
    return null;
  }

  for (const rule of BANK_BRAND_RULES) {
    if (rule.match.test(normalized)) {
      return rule.slug;
    }
  }

  return null;
}
