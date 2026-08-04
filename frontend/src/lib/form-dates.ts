export function toDateInputValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function parseDateInputValue(value: string) {
  if (!value) {
    return undefined;
  }

  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) {
    return undefined;
  }

  return new Date(year, month - 1, day);
}

export function parseLocalDate(value: string) {
  const datePart = value.slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePart);
  if (!match) {
    return undefined;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!year || !month || !day) {
    return undefined;
  }

  return new Date(year, month - 1, day);
}

const PERIOD_TZ = "America/Sao_Paulo";

/** Calendar Y/M/D for an instant in the app's financial timezone (not the runner's local TZ). */
function calendarPartsInPeriodTz(instant: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: PERIOD_TZ,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(instant);

  return {
    year: Number(parts.find((part) => part.type === "year")?.value),
    month: Number(parts.find((part) => part.type === "month")?.value),
    day: Number(parts.find((part) => part.type === "day")?.value),
  };
}

/**
 * Parses API period boundaries without turning `…T02:59Z` (fim do dia em America/Sao_Paulo)
 * into the next calendar day on UTC runners.
 */
export function parsePeriodBoundaryDate(value: string) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return parseLocalDate(value);
  }

  const instant = new Date(value);
  if (Number.isNaN(instant.getTime())) {
    return parseLocalDate(value);
  }

  const { year, month, day } = calendarPartsInPeriodTz(instant);
  if (!year || !month || !day) {
    return parseLocalDate(value);
  }

  return new Date(year, month - 1, day);
}

export function toDateInputValueFromIso(value?: string | null) {
  if (!value) {
    return "";
  }

  const date = parseLocalDate(value);
  return date ? toDateInputValue(date) : "";
}

export function toMonthInputValue(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function parseMonthInputValue(value: string) {
  if (!value) {
    return undefined;
  }

  const [year, month] = value.split("-").map(Number);
  if (!year || !month || month < 1 || month > 12) {
    return undefined;
  }

  return { year, month };
}

export function toMonthInputValueFromIso(value?: string | null) {
  if (!value) {
    return "";
  }

  const date = parseLocalDate(value);
  return date ? toMonthInputValue(date) : "";
}

export function formatMonthYearLabel(year: number, month: number) {
  return new Date(year, month - 1, 1).toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });
}
