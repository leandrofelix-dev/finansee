import { z } from "zod";

export const banUserSchema = z.object({
  banned: z.boolean(),
  reason: z.string().max(500).optional(),
});

export const resetPasswordSchema = z.object({
  password: z.string().min(8, "A senha deve ter ao menos 8 caracteres"),
});

export type BanUserInput = z.infer<typeof banUserSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
