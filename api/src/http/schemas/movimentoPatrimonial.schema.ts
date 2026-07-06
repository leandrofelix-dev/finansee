import { z } from "zod";
import { TipoPatrimonioSchema } from "./posicaoPatrimonial.schema.js";

export const TipoMovimentoPatrimonioSchema = z.enum(["APORTE", "RETIRADA", "AJUSTE_INICIAL"]);

export const createMovimentoPatrimonialSchema = z.object({
  escopo: TipoPatrimonioSchema.default("RESERVA_EMERGENCIA"),
  tipo: z.enum(["APORTE", "RETIRADA"]),
  valor: z.coerce.number().positive(),
  data: z.coerce.date(),
  descricao: z.string().min(1),
});

export const updateMovimentoPatrimonialSchema = createMovimentoPatrimonialSchema;

export const migrateLegacyReserveSchema = z.object({
  items: z
    .array(
      z.object({
        posicaoId: z.string().uuid(),
        data: z.coerce.date(),
      })
    )
    .min(1),
});
