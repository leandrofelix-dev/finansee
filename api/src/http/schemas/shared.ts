import { z } from "zod";

export const moneyField = z.union([z.string(), z.number()]);

export const optionalMoneyField = moneyField.optional();

export const boolish = z.union([z.boolean(), z.string()]).optional();

export const optionalIntField = z.union([z.string(), z.number()]).optional();

export const recurrenceTypeField = z
  .string()
  .optional()
  .transform((value) => value ?? "NENHUMA");

export const activeRecurrenceTypeField = z
  .string()
  .optional()
  .transform((value) => value ?? "MENSAL");

export const uuidField = z.string().uuid();

export const optionalUuidField = z.union([z.string().uuid(), z.literal(""), z.null()]).optional();
