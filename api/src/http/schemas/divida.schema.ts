import { z } from "zod";
import { boolish, moneyField, optionalIntField, optionalUuidField } from "./shared.js";

export const createDividaSchema = z.object({
  descricao: z.string().min(1),
  valor: moneyField,
  recorrente: boolish,
  data: z.string().min(1),
  diaVencimento: optionalIntField,
  categoriaId: optionalUuidField,
  dataFim: z.string().nullable().optional(),
  pago: boolish,
});

export const updateDividaSchema = createDividaSchema;

export type CreateDividaInput = z.infer<typeof createDividaSchema>;
