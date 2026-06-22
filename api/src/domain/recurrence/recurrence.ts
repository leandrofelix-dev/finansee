export type RecurrenceType = "NENHUMA" | "SEMANAL" | "QUINZENAL" | "MENSAL" | "ANUAL";

export type ActiveRecurrenceType = Exclude<RecurrenceType, "NENHUMA">;

const RECURRENCE_TYPE_MAP: Record<string, RecurrenceType> = {
  NONE: "NENHUMA",
  NENHUMA: "NENHUMA",
  WEEKLY: "SEMANAL",
  SEMANAL: "SEMANAL",
  BIWEEKLY: "QUINZENAL",
  QUINZENAL: "QUINZENAL",
  MONTHLY: "MENSAL",
  MENSAL: "MENSAL",
  YEARLY: "ANUAL",
  ANUAL: "ANUAL",
};

export function normalizeRecurrenceType(
  value: string | undefined,
  defaultType: RecurrenceType = "NENHUMA"
): RecurrenceType {
  const key = String(value ?? defaultType).toUpperCase();
  const normalized = RECURRENCE_TYPE_MAP[key];
  if (!normalized) {
    throw new Error("Invalid recurrence type");
  }
  return normalized;
}

function toInt(value: string | number | null | undefined) {
  if (value === undefined || value === null || value === "") return null;
  return Number.parseInt(String(value), 10);
}

export type RecurrenceScheduleInput = {
  tipoRecorrencia: RecurrenceType;
  diaRecorrencia?: string | number | null;
  mesRecorrencia?: string | number | null;
};

export type ValidatedRecurrenceSchedule = {
  tipoRecorrencia: RecurrenceType;
  diaRecorrencia: number | null;
  mesRecorrencia: number | null;
};

export function validateRecurrenceSchedule(
  input: RecurrenceScheduleInput,
  options?: { allowNone?: boolean }
): ValidatedRecurrenceSchedule {
  const { tipoRecorrencia } = input;
  const allowNone = options?.allowNone ?? false;

  if (tipoRecorrencia === "NENHUMA") {
    if (!allowNone) {
      throw new Error("Invalid recurrence type");
    }
    return { tipoRecorrencia, diaRecorrencia: null, mesRecorrencia: null };
  }

  const diaRecorrencia = toInt(input.diaRecorrencia);
  let mesRecorrencia = toInt(input.mesRecorrencia);

  if (tipoRecorrencia === "SEMANAL") {
    if (diaRecorrencia === null || diaRecorrencia < 0 || diaRecorrencia > 6) {
      throw new Error("Invalid recurrence day");
    }
  } else if (tipoRecorrencia === "QUINZENAL" || tipoRecorrencia === "MENSAL") {
    if (diaRecorrencia === null || diaRecorrencia < 1 || diaRecorrencia > 31) {
      throw new Error("Invalid recurrence day");
    }
  } else if (tipoRecorrencia === "ANUAL") {
    if (
      diaRecorrencia === null ||
      diaRecorrencia < 1 ||
      diaRecorrencia > 31 ||
      mesRecorrencia === null ||
      mesRecorrencia < 1 ||
      mesRecorrencia > 12
    ) {
      throw new Error("Invalid yearly recurrence");
    }
  } else {
    throw new Error("Invalid recurrence type");
  }

  if (tipoRecorrencia !== "ANUAL") {
    mesRecorrencia = null;
  }

  return { tipoRecorrencia, diaRecorrencia, mesRecorrencia };
}

/** Maps diaRecorrencia to diaVencimento for legacy DB column kept in sync on write. */
export function dueDayFromRecurrenceDay(
  tipoRecorrencia: ActiveRecurrenceType,
  diaRecorrencia: number | null
): number {
  if (tipoRecorrencia === "SEMANAL") {
    return 1;
  }
  return diaRecorrencia ?? 1;
}
