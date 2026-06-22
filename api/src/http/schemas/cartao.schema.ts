import { z } from "zod";
import { moneyField } from "./shared.js";

export const createCartaoSchema = z.object({
  nome: z.string().min(1),
  limite: moneyField,
  diaFechamento: z.union([z.string(), z.number()]),
  diaVencimento: z.union([z.string(), z.number()]),
  cor: z.string().min(1),
});

export const updateCartaoSchema = createCartaoSchema;

export type CreateCartaoInput = z.infer<typeof createCartaoSchema>;
