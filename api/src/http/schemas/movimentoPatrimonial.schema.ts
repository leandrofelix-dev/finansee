import { z } from "zod";
import { parseLocalDateInput } from "../../domain/dates.js";
import { TipoPatrimonioSchema } from "./posicaoPatrimonial.schema.js";

export const TipoMovimentoPatrimonioSchema = z.enum(["APORTE", "RETIRADA", "AJUSTE_INICIAL"]);

const civilDate = z.union([z.string().min(1), z.date()]).transform((value, ctx) => {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Informe uma data válida." });
      return z.NEVER;
    }
    return value;
  }

  const parsed = parseLocalDateInput(value);
  if (Number.isNaN(parsed.getTime())) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Informe uma data válida." });
    return z.NEVER;
  }
  return parsed;
});

export const createMovimentoPatrimonialSchema = z.object({
  escopo: TipoPatrimonioSchema,
  tipo: z.enum(["APORTE", "RETIRADA"]),
  valor: z.coerce.number({ invalid_type_error: "Informe um valor válido." }).positive({
    message: "Informe um valor maior que zero.",
  }),
  data: civilDate,
  descricao: z.string().min(1),
});

export const updateMovimentoPatrimonialSchema = createMovimentoPatrimonialSchema;
