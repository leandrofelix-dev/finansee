import { z } from "zod";
import { boolish, moneyField, optionalIntField } from "./shared.js";

export const createEntradaSchema = z.object({
  descricao: z.string().min(1),
  observacoes: z.string().optional(),
  valor: moneyField,
  tipoRecorrencia: z.string().optional(),
  recorrente: boolish,
  isRecurring: boolish,
  diaRecorrencia: optionalIntField,
  recurrenceDay: optionalIntField,
  mesRecorrencia: optionalIntField,
  recurrenceMonth: optionalIntField,
  quantidadeRecorrencias: optionalIntField,
  data: z.string().optional(),
  dataFim: z.string().optional(),
});

export const updateEntradaSchema = createEntradaSchema;

export type CreateEntradaInput = z.infer<typeof createEntradaSchema>;
