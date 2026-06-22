import { z } from "zod";
import { moneyField, optionalIntField, optionalUuidField } from "./shared.js";

export const createCompraParceladaSchema = z.object({
  descricao: z.string().min(1),
  valorTotal: moneyField,
  quantidadeParcelas: z.union([z.string(), z.number()]),
  parcelaInicial: optionalIntField,
  dataInicio: z.string().min(1),
  formaPagamento: z.string().optional(),
  descricaoFormaPagamento: z.string().nullable().optional(),
  cartaoId: optionalUuidField,
  categoriaId: z.string().uuid(),
});

export const updateCompraParceladaSchema = createCompraParceladaSchema;

export type CreateCompraParceladaInput = z.infer<typeof createCompraParceladaSchema>;
