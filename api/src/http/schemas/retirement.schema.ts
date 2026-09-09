import { z } from "zod";

export const coastFireSimulateSchema = z.object({
  retirementAge: z.coerce.number().int().min(18).max(120),
  monthlyContribution: z.coerce.number().min(0),
  desiredMonthlyIncome: z.coerce.number().min(0),
  realReturnRatePercent: z.coerce.number().min(0).max(20),
  withdrawalRatePercent: z.coerce.number().gt(0).max(20),
  targetCoastAge: z.number().int().min(18).max(120).nullable().optional(),
  persist: z.boolean().optional(),
});

export type CoastFireSimulateInput = z.infer<typeof coastFireSimulateSchema>;
