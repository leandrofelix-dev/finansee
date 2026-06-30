import { z } from "zod";

export const TipoPatrimonioSchema = z.enum(["RESERVA_EMERGENCIA", "OUTRO_INVESTIMENTO"]);

export const createPosicaoPatrimonialSchema = z.object({
  descricao: z.string().min(1),
  valor: z.coerce.number().nonnegative(),
  tipo: TipoPatrimonioSchema,
});

export const updatePosicaoPatrimonialSchema = createPosicaoPatrimonialSchema;

export type CreatePosicaoPatrimonialInput = z.infer<typeof createPosicaoPatrimonialSchema>;
