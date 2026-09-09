import type { TipoRecorrencia } from "@prisma/client";
import { parseLocalDateInput } from "../dates.js";
import {
  dueDayFromRecurrenceDay,
  normalizeRecurrenceType,
  validateRecurrenceSchedule,
  type ActiveRecurrenceType,
} from "../recurrence/recurrence.js";

export type ExpenseRecurrenceType = ActiveRecurrenceType;

type FixedExpensePayload = {
  descricao?: string;
  valor?: string | number;
  margemVariacao?: string | number;
  tipoRecorrencia?: string;
  diaRecorrencia?: string | number;
  recurrenceDay?: string | number;
  mesRecorrencia?: string | number;
  recurrenceMonth?: string | number;
  categoriaId?: string;
  dataInicio?: string;
  dataFim?: string | null;
  ativo?: string | boolean;
  reservaEmergencia?: string | boolean;
};

function dateFromParts(year: number, month: number, day: number) {
  return new Date(year, month - 1, day, 12, 0, 0, 0);
}

export function buildFixedExpenseData(body: FixedExpensePayload) {
  const { descricao, valor, categoriaId } = body;

  if (!descricao || valor === undefined || !categoriaId) {
    throw new Error("Missing required fields");
  }

  const now = new Date();
  const tipoRecorrencia = normalizeRecurrenceType(body.tipoRecorrencia, "MENSAL") as ActiveRecurrenceType;
  const schedule = validateRecurrenceSchedule({
    tipoRecorrencia,
    diaRecorrencia: body.diaRecorrencia ?? body.recurrenceDay,
    mesRecorrencia: body.mesRecorrencia ?? body.recurrenceMonth,
  });
  const { diaRecorrencia, mesRecorrencia } = schedule;


  // Default start is the recurrence day in the current civil month so the first
  // occurrence is visible immediately when "Início opcional" is left empty.
  const dataInicio = body.dataInicio
    ? new Date(body.dataInicio)
    : tipoRecorrencia === "ANUAL"
      ? dateFromParts(
          now.getFullYear(),
          mesRecorrencia ?? now.getMonth() + 1,
          diaRecorrencia ?? now.getDate()
        )
      : dateFromParts(now.getFullYear(), now.getMonth() + 1, diaRecorrencia ?? now.getDate());

  // diaVencimento is kept in DB for legacy queries/sorting; always synced from diaRecorrencia on write.
  const diaVencimento = dueDayFromRecurrenceDay(tipoRecorrencia, diaRecorrencia);

  return {
    descricao,
    valor: Number.parseFloat(String(valor)),
    margemVariacao:
      body.margemVariacao !== undefined && body.margemVariacao !== ""
        ? Number.parseFloat(String(body.margemVariacao))
        : 0,
    diaVencimento,
    tipoRecorrencia: tipoRecorrencia as TipoRecorrencia,
    diaRecorrencia,
    mesRecorrencia,
    categoriaId,
    dataInicio,
    dataFim: body.dataFim ? new Date(body.dataFim) : null,
    ativo: body.ativo !== undefined ? body.ativo === true || body.ativo === "true" : true,
    reservaEmergencia:
      body.reservaEmergencia !== undefined
        ? body.reservaEmergencia === true || body.reservaEmergencia === "true"
        : false,
  };
}
