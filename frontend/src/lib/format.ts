import { parseLocalDate } from "@/lib/form-dates";
import { HIDDEN_CURRENCY_MASK, areValuesHidden } from "@/lib/hide-values";

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function formatCurrency(value: number) {
  if (areValuesHidden()) return HIDDEN_CURRENCY_MASK;
  return currencyFormatter.format(value);
}

/** Axis / compact ticks: blank when masked so charts don't leak a wall of identical masks. */
export function formatCurrencyTick(value: number) {
  if (areValuesHidden()) return "";
  return currencyFormatter.format(value).replace("R$", "R$ ");
}

export function formatCompactCurrency(value: number) {
  if (areValuesHidden()) return HIDDEN_CURRENCY_MASK;
  const abs = Math.abs(value);
  const formatted = (amount: number, digits: number) =>
    amount.toLocaleString("pt-BR", { maximumFractionDigits: digits, minimumFractionDigits: 0 });

  if (abs >= 1_000_000) {
    return `R$ ${formatted(value / 1_000_000, 2)}M`;
  }
  if (abs >= 1_000) {
    return `R$ ${formatted(value / 1_000, abs >= 10_000 ? 0 : 1)} mil`;
  }
  return currencyFormatter.format(value);
}

export function formatDate(value?: string | Date | null) {
  if (!value) return "-";
  if (value instanceof Date) {
    return value.toLocaleDateString("pt-BR");
  }
  const local = parseLocalDate(value);
  return (local ?? new Date(value)).toLocaleDateString("pt-BR");
}

export function formatMonthYear(month: number, year: number) {
  return `${String(month).padStart(2, "0")}/${year}`;
}

export function formatDueDay(day: number) {
  return `Dia ${day}`;
}

export function formatDateTime(value: string) {
  const local = parseLocalDate(value);
  const date = local ?? new Date(value);

  if (local && /^\d{4}-\d{2}-\d{2}$/.test(value.slice(0, 10)) && !value.includes("T")) {
    return date.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "short",
    });
  }

  if (local && /T00:00:00(?:\.000)?Z$/.test(value)) {
    return date.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "short",
    });
  }

  return date.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}
