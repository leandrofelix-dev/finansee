import { parseLocalDate } from "@/lib/form-dates";

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function formatCurrency(value: number) {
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
