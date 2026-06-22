import { z } from "zod";
import { boolish, moneyField, optionalMoneyField, uuidField } from "./shared.js";

const statusFaturaField = z.enum(["ABERTA", "FECHADA", "PAGA", "OPEN", "CLOSED", "PAID"]);

export const createFaturaSchema = z.object({
  cartaoId: uuidField,
  mes: z.union([z.string(), z.number()]),
  ano: z.union([z.string(), z.number()]),
  valorReal: moneyField,
  valorEsperado: optionalMoneyField,
  status: statusFaturaField.optional(),
  pago: boolish,
  valorRealManual: boolish,
});

export const updateFaturaSchema = z.object({
  cartaoId: uuidField,
  mes: z.union([z.string(), z.number()]),
  ano: z.union([z.string(), z.number()]),
  valorReal: moneyField,
  valorEsperado: optionalMoneyField,
  status: statusFaturaField,
  valorRealManual: boolish,
});

export type CreateFaturaInput = z.infer<typeof createFaturaSchema>;
