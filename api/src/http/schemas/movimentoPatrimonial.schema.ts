import { z } from "zod";
import { parseLocalDateInput } from "../../domain/dates.js";
import { TipoPatrimonioSchema } from "./posicaoPatrimonial.schema.js";

export const TipoMovimentoPatrimonioSchema = z.enum(["APORTE", "RETIRADA", "AJUSTE_INICIAL"]);

/** Parse YYYY-MM-DD (or ISO date prefix) as a local civil Date at noon. */
const civilDateSchema = z
  .string()
  .min(1, { message: "Informe uma data válida." })
  .transform((value) => parseLocalDateInput(value))
  .pipe(z.date({ invalid_type_error: "Informe uma data válida." }));

export const createMovimentoPatrimonialSchema = z.object({
  escopo: TipoPatrimonioSchema,
  tipo: z.enum(["APORTE", "RETIRADA"]),
  valor: z.coerce.number({ invalid_type_error: "Informe um valor válido." }).positive({
    message: "Informe um valor maior que zero.",
  }),
  data: civilDateSchema,
  descricao: z.string().min(1),
});

export const updateMovimentoPatrimonialSchema = createMovimentoPatrimonialSchema;
