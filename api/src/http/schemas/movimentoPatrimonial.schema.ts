import { z } from "zod";
import { TipoPatrimonioSchema } from "./posicaoPatrimonial.schema.js";

export const TipoMovimentoPatrimonioSchema = z.enum(["APORTE", "RETIRADA", "AJUSTE_INICIAL"]);

export const createMovimentoPatrimonialSchema = z.object({
  escopo: TipoPatrimonioSchema,
  tipo: z.enum(["APORTE", "RETIRADA"]),
  valor: z.coerce.number({ invalid_type_error: "Informe um valor válido." }).positive({
    message: "Informe um valor maior que zero.",
  }),
  data: z.coerce.date(),
  descricao: z.string().min(1),
});

export const updateMovimentoPatrimonialSchema = createMovimentoPatrimonialSchema;
