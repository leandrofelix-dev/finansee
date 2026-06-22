import { z } from "zod";
import { activeRecurrenceTypeField, boolish, moneyField, optionalIntField, uuidField } from "./shared.js";

export const createDespesaFixaSchema = z.object({
  descricao: z.string().min(1),
  valor: moneyField,
  margemVariacao: moneyField.optional(),
  tipoRecorrencia: activeRecurrenceTypeField,
  diaRecorrencia: optionalIntField,
  recurrenceDay: optionalIntField,
  mesRecorrencia: optionalIntField,
  recurrenceMonth: optionalIntField,
  categoriaId: uuidField,
  dataInicio: z.string().optional(),
  dataFim: z.string().nullable().optional(),
  ativo: boolish,
  reservaEmergencia: boolish,
});

export const updateDespesaFixaSchema = createDespesaFixaSchema;

export type CreateDespesaFixaInput = z.infer<typeof createDespesaFixaSchema>;
