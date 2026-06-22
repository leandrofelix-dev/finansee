import { z } from "zod";
import { optionalMoneyField } from "./shared.js";

export const createCategoriaSchema = z.object({
  nome: z.string().min(1),
  cor: z.string().min(1),
  icone: z.string().min(1),
  percentualAlocacao: optionalMoneyField,
  limiteMaximo: optionalMoneyField,
});

export const updateCategoriaSchema = createCategoriaSchema;

export type CreateCategoriaInput = z.infer<typeof createCategoriaSchema>;
