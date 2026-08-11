import type { BankBrandSlug } from "@/lib/bank-brand";

import bancodobrasil from "@/assets/banks/bancodobrasil.svg?raw";
import bradesco from "@/assets/banks/bradesco.svg?raw";
import c6bank from "@/assets/banks/c6bank.svg?raw";
import caixa from "@/assets/banks/caixa.svg?raw";
import digio from "@/assets/banks/digio.svg?raw";
import inter from "@/assets/banks/inter.svg?raw";
import itau from "@/assets/banks/itau.svg?raw";
import mercadopago from "@/assets/banks/mercadopago.svg?raw";
import neon from "@/assets/banks/neon.svg?raw";
import next from "@/assets/banks/next.svg?raw";
import nubank from "@/assets/banks/nubank.svg?raw";
import original from "@/assets/banks/original.svg?raw";
import pagbank from "@/assets/banks/pagbank.svg?raw";
import picpay from "@/assets/banks/picpay.svg?raw";
import safra from "@/assets/banks/safra.svg?raw";
import santander from "@/assets/banks/santander.svg?raw";
import sicoob from "@/assets/banks/sicoob.svg?raw";
import sicredi from "@/assets/banks/sicredi.svg?raw";
import xp from "@/assets/banks/xp.svg?raw";

const BANK_ICON_SVG: Record<BankBrandSlug, string> = {
  bancodobrasil,
  bradesco,
  c6bank,
  caixa,
  digio,
  inter,
  itau,
  mercadopago,
  neon,
  next,
  nubank,
  original,
  pagbank,
  picpay,
  safra,
  santander,
  sicoob,
  sicredi,
  xp,
};

function prepareBankSvg(raw: string) {
  return raw
    .replace(/<\?xml[\s\S]*?\?>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<svg\b([^>]*)>/i, (_match, attrs: string) => {
      const cleanedAttrs = String(attrs)
        .replace(/\s(width|height)="[^"]*"/gi, "")
        .trim();

      return `<svg width="100%" height="100%" focusable="false" aria-hidden="true" ${cleanedAttrs}>`;
    });
}

const preparedIconCache = new Map<BankBrandSlug, string>();

export function getBankIconSvg(slug: BankBrandSlug) {
  const cached = preparedIconCache.get(slug);
  if (cached) {
    return cached;
  }

  const prepared = prepareBankSvg(BANK_ICON_SVG[slug]);
  preparedIconCache.set(slug, prepared);
  return prepared;
}
