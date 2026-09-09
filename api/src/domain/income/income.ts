import type { TipoRecorrencia } from "@prisma/client";
import { parseLocalDateInput } from "../dates.js";
import { toMoneyDecimal } from "../money.js";
import {
  normalizeRecurrenceType,
  validateRecurrenceSchedule,
  type RecurrenceType,
} from "../recurrence/recurrence.js";

export type IncomeRecurrenceType = RecurrenceType;

type IncomePayload = {
  descricao?: string;
  observacoes?: string;
  valor?: string | number;
  recorrente?: string | boolean;
  isRecurring?: string | boolean;
  tipoRecorrencia?: string;
  diaRecorrencia?: string | number;
  recurrenceDay?: string | number;
  mesRecorrencia?: string | number;
  recurrenceMonth?: string | number;
  quantidadeRecorrencias?: string | number;
  durationType?: string;
  data?: string;
  dataFim?: string;
};

function toInt(value: string | number | undefined) {
  if (value === undefined || value === "") return null;
  return Number.parseInt(String(value), 10);
}

function normalizeNotes(value: unknown) {
  if (value === undefined || value === null) return null;
  const trimmed = String(value).trim();
  return trimmed.length > 0 ? trimmed : null;
}

function dateFromParts(year: number, month: number, day: number) {
  return new Date(year, month - 1, day, 12, 0, 0, 0);
}

function clampDay(year: number, monthIndex: number, day: number) {
  return Math.min(day, new Date(year, monthIndex + 1, 0).getDate());
}

function resolveRecurrenceType(body: IncomePayload): RecurrenceType {
  if (body.tipoRecorrencia !== undefined && body.tipoRecorrencia !== "") {
    return normalizeRecurrenceType(body.tipoRecorrencia);
  }

  const legacyRecurring =
    body.recorrente === true ||
    body.recorrente === "true" ||
    body.isRecurring === true ||
    body.isRecurring === "true";

  const legacyNonRecurring =
    body.recorrente === false ||
    body.recorrente === "false" ||
    body.isRecurring === false ||
    body.isRecurring === "false";

  if (legacyRecurring) {
    return normalizeRecurrenceType(body.tipoRecorrencia, "MENSAL");
  }
  if (legacyNonRecurring) {
    return "NENHUMA";
  }

  return "NENHUMA";
}

function addOccurrences(start: Date, type: RecurrenceType, count: number) {
  const occurrenceIndex = Math.max(0, count - 1);
  const result = new Date(start);

  if (type === "SEMANAL") {
    result.setDate(result.getDate() + occurrenceIndex * 7);
    return result;
  }

  if (type === "QUINZENAL") {
    result.setDate(result.getDate() + occurrenceIndex * 14);
    return result;
  }

  if (type === "ANUAL") {
    result.setFullYear(result.getFullYear() + occurrenceIndex);
    return result;
  }

  const targetMonth = result.getMonth() + occurrenceIndex;
  const year = result.getFullYear() + Math.floor(targetMonth / 12);
  const monthIndex = targetMonth % 12;
  return new Date(year, monthIndex, clampDay(year, monthIndex, start.getDate()), 12, 0, 0, 0);
}

export function buildIncomeData(body: IncomePayload) {
  const { descricao, valor } = body;

  if (!descricao || valor === undefined) {
    throw new Error("Missing required fields");
  }

  const now = new Date();
  const recurrenceType = resolveRecurrenceType(body);
  const schedule = validateRecurrenceSchedule(
    {
      tipoRecorrencia: recurrenceType,
      diaRecorrencia: body.diaRecorrencia ?? body.recurrenceDay,
      mesRecorrencia: body.mesRecorrencia ?? body.recurrenceMonth,
    },
    { allowNone: true }
  );
  const normalizedType = schedule.tipoRecorrencia;
  const recorrente = normalizedType !== "NENHUMA";
  const { diaRecorrencia, mesRecorrencia } = schedule;
  let quantidadeRecorrencias: number | null = null;
  let dataFim: Date | null = null;
  let data: Date;

  if (!recorrente) {
    if (!body.data) throw new Error("Missing required fields");
    data = parseLocalDateInput(body.data);
  } else if (normalizedType === "SEMANAL") {
    data = body.data
      ? parseLocalDateInput(body.data)
      : dateFromParts(now.getFullYear(), now.getMonth() + 1, 1);
  } else if (normalizedType === "QUINZENAL" || normalizedType === "MENSAL") {
    if (body.data) {
      const startDate = parseLocalDateInput(body.data);
      data = dateFromParts(startDate.getFullYear(), startDate.getMonth() + 1, diaRecorrencia as number);
    } else {
      data = dateFromParts(now.getFullYear(), now.getMonth() + 1, diaRecorrencia as number);
    }
  } else if (normalizedType === "ANUAL") {
    const year = body.data ? parseLocalDateInput(body.data).getFullYear() : now.getFullYear();
    data = dateFromParts(year, mesRecorrencia as number, diaRecorrencia as number);
  } else {
    throw new Error("Invalid recurrence type");
  }

  if (recorrente) {
    quantidadeRecorrencias = toInt(body.quantidadeRecorrencias);
    const hasCountLimit = quantidadeRecorrencias !== null && quantidadeRecorrencias > 0;
    const hasDateLimit = Boolean(body.dataFim);

    if (hasCountLimit) {
      dataFim = addOccurrences(data, normalizedType, quantidadeRecorrencias as number);
    } else if (hasDateLimit) {
      dataFim = parseLocalDateInput(body.dataFim as string);
    }

    if (dataFim && dataFim < data) {
      throw new Error("Invalid recurrence end date");
    }
  }

  return {
    descricao,
    observacoes: normalizeNotes(body.observacoes),
    valor: toMoneyDecimal(Number.parseFloat(String(valor))),
    recorrente,
    tipoRecorrencia: normalizedType as TipoRecorrencia,
    diaRecorrencia,
    mesRecorrencia,
    quantidadeRecorrencias,
    data,
    dataFim,
  };
}

export function recurrenceLabel(income: {
  recorrente: boolean;
  tipoRecorrencia?: string | null;
  diaRecorrencia?: number | null;
  mesRecorrencia?: number | null;
  quantidadeRecorrencias?: number | null;
  data: string | Date;
  dataFim?: string | Date | null;
}) {
  if (!income.recorrente) {
    return `Isolada · ${new Date(income.data).toLocaleDateString("pt-BR")}`;
  }

  const type = income.tipoRecorrencia ?? "MENSAL";
  const day = income.diaRecorrencia ?? new Date(income.data).getDate();
  const month = income.mesRecorrencia ?? new Date(income.data).getMonth() + 1;

  let label = `Mensal · dia ${day}`;

  if (type === "SEMANAL") {
    const weekdays = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
    label = `Semanal · ${weekdays[day] ?? "dia inválido"}`;
  } else if (type === "QUINZENAL") {
    label = `Quinzenal · dias ${day} e ${Math.min(day + 14, 31)}`;
  } else if (type === "ANUAL") {
    label = `Anual · ${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}`;
  }

  if (income.quantidadeRecorrencias) {
    const parcels =
      income.quantidadeRecorrencias === 1
        ? "1 parcela"
        : `${income.quantidadeRecorrencias} parcelas`;
    return `${label} · ${parcels}`;
  }
  if (income.dataFim) return `${label} · até ${new Date(income.dataFim).toLocaleDateString("pt-BR")}`;
  return label;
}
