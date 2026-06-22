import { z } from "zod";
import { moneyField, optionalUuidField } from "./shared.js";

export const createMovimentacaoSchema = z.object({
  descricao: z.string().min(1),
  valor: moneyField,
  data: z.string().min(1),
  tipo: z.enum(["ENTRADA", "SAIDA", "INCOME", "EXPENSE"]),
  categoriaId: optionalUuidField,
  cartaoId: optionalUuidField,
  compraParceladaId: optionalUuidField,
});

export const updateMovimentacaoSchema = createMovimentacaoSchema;

export type CreateMovimentacaoInput = z.infer<typeof createMovimentacaoSchema>;
