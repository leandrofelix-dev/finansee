export function moneyAmount(value: unknown): number {
  if (value === null || value === undefined || value === "") {
    return 0;
  }

  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  const raw = String(value).trim();
  if (!raw) {
    return 0;
  }

  // Brazilian display/input: 1.234,56 (dot = thousands, comma = decimal)
  if (raw.includes(",")) {
    const normalized = raw.replace(/\./g, "").replace(",", ".");
    const parsed = Number.parseFloat(normalized);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) ? parsed : 0;
}

/** Integer cents from an amount (number or numeric string). */
export function centsFromAmount(value: unknown): number {
  return Math.round(moneyAmount(value) * 100);
}

/** Digits-only string → integer cents (last two digits are cents). */
export function centsFromDigitString(digits: string): number | null {
  const cleaned = digits.replace(/\D/g, "");
  if (!cleaned) {
    return null;
  }

  return Number.parseInt(cleaned, 10);
}

/** Display as pt-BR with always 2 decimal places (e.g. 1.234,56). */
export function formatCentsDisplay(cents: number): string {
  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

/** Canonical form/API value using `.` as decimal separator. */
export function formatCentsCanonical(cents: number): string {
  return String(Number((cents / 100).toFixed(2)));
}
