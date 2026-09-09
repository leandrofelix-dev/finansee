import { Router } from "express";
import { getFinancialSnapshot } from "../../../domain/finance/index.js";
import { getPatrimonyTotals } from "../../../domain/patrimony/patrimony.js";
import {
  ageFromBirthDate,
  fetchMinimumWage,
  fetchSelic,
  simulateCoastFire,
} from "../../../domain/retirement/index.js";
import {
  allocatePlannedAporte,
  computeEmergencyReserveTarget,
  getUserPreferences,
  plannedMonthlyAportesTotal,
  updateUserPreferences,
} from "../../../domain/user/preferences.js";
import { apiPath, defaultMeta } from "../../hateoas/resources.js";
import { link, resourceResponse } from "../../hateoas/types.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { AppError } from "../../middleware/error-handler.js";
import { coastFireSimulateSchema } from "../../schemas/retirement.schema.js";
import { asyncHandler, serialize } from "../../utils/helpers.js";
import { parseBody } from "../../utils/validate.js";

export const retirementRouter = Router();

retirementRouter.use(requireAuth);

function retirementLinks() {
  return {
    self: link(apiPath("/retirement/coast-fire")),
    simulate: link(apiPath("/retirement/coast-fire"), "POST"),
    preferences: link(apiPath("/me/preferences"), "PUT"),
    dashboard: link(apiPath("/dashboard")),
    posicoesPatrimoniais: link(apiPath("/patrimony")),
  };
}

async function buildCoastFireResource(
  userId: string,
  plan: {
    retirementAge: number;
    monthlyContribution: number;
    desiredMonthlyIncome: number;
    realReturnRatePercent: number;
    withdrawalRatePercent: number;
    targetCoastAge?: number | null;
  }
) {
  const [preferences, patrimony, minimumWage, selic, snapshot] = await Promise.all([
    getUserPreferences(userId),
    getPatrimonyTotals(userId),
    fetchMinimumWage(),
    fetchSelic(),
    getFinancialSnapshot(userId),
  ]);

  const { targetAmount } = computeEmergencyReserveTarget({
    fixedProjected: snapshot.fixedProjected,
    emergencyReserveContribution: snapshot.emergencyReserveAmount ?? 0,
    installmentProjected: snapshot.installmentProjected,
    debtProjected: snapshot.debtProjected,
    invoiceProjected: snapshot.invoicePeriodTotal ?? snapshot.invoiceProjected,
    months: preferences.emergencyReserveTargetMonths,
    marginPercent: preferences.emergencyReserveMarginPercent,
  });
  const allocation = allocatePlannedAporte({
    monthlyTotal: plan.monthlyContribution,
    currentReserve: patrimony.reservaEmergencia,
    reserveTarget: targetAmount,
  });
  const currentAge = preferences.birthDate ? ageFromBirthDate(preferences.birthDate) : null;
  const now = new Date();

  const context = {
    birthDate: preferences.birthDate,
    idadeAtual: currentAge,
    patrimonioInvestido: patrimony.outrosInvestimentos,
    reservaEmergencia: patrimony.reservaEmergencia,
    reservaCompleta: allocation.complete,
    mesesAteAportesEmInvestimentos: allocation.monthsUntilComplete,
    salarioMinimo: minimumWage,
    selic,
    plano: {
      retirementAge: plan.retirementAge,
      monthlyContribution: plan.monthlyContribution,
      desiredMonthlyIncome: plan.desiredMonthlyIncome,
      realReturnRatePercent: plan.realReturnRatePercent,
      withdrawalRatePercent: plan.withdrawalRatePercent,
      targetCoastAge: plan.targetCoastAge ?? null,
    },
  };

  if (currentAge === null) {
    return {
      ...context,
      simulacao: null,
    };
  }

  try {
    const simulacao = simulateCoastFire({
      currentAge,
      currentYear: now.getFullYear(),
      currentWealth: patrimony.outrosInvestimentos,
      monthlyContribution: plan.monthlyContribution,
      retirementAge: plan.retirementAge,
      realReturnRate: plan.realReturnRatePercent / 100,
      withdrawalRate: plan.withdrawalRatePercent / 100,
      desiredMonthlyIncome: plan.desiredMonthlyIncome,
      minimumWage: minimumWage.valor,
      targetCoastAge: plan.targetCoastAge,
      reserveRemaining: allocation.remaining,
    });

    return {
      ...context,
      simulacao,
    };
  } catch (error) {
    throw new AppError(400, error instanceof Error ? error.message : "Não foi possível simular o Coast FIRE");
  }
}

retirementRouter.get(
  "/coast-fire",
  asyncHandler(async (req, res) => {
    const preferences = await getUserPreferences(req.user!.id);
    const data = await buildCoastFireResource(req.user!.id, {
      retirementAge: preferences.retirementAge,
      monthlyContribution: plannedMonthlyAportesTotal(preferences),
      desiredMonthlyIncome: preferences.desiredMonthlyIncome,
      realReturnRatePercent: preferences.realReturnRatePercent,
      withdrawalRatePercent: preferences.withdrawalRatePercent,
      targetCoastAge: preferences.targetCoastAge,
    });

    res.json(resourceResponse(serialize(data), retirementLinks(), undefined, defaultMeta));
  })
);

retirementRouter.post(
  "/coast-fire",
  asyncHandler(async (req, res) => {
    const body = parseBody(coastFireSimulateSchema, req.body);

    if (body.persist !== false) {
      await updateUserPreferences(req.user!.id, {
        retirementAge: body.retirementAge,
        plannedMonthlyContribution: body.monthlyContribution,
        desiredMonthlyIncome: body.desiredMonthlyIncome,
        realReturnRatePercent: body.realReturnRatePercent,
        withdrawalRatePercent: body.withdrawalRatePercent,
        targetCoastAge: body.targetCoastAge === undefined ? undefined : body.targetCoastAge,
      });
    }

    const data = await buildCoastFireResource(req.user!.id, {
      retirementAge: body.retirementAge,
      monthlyContribution: body.monthlyContribution,
      desiredMonthlyIncome: body.desiredMonthlyIncome,
      realReturnRatePercent: body.realReturnRatePercent,
      withdrawalRatePercent: body.withdrawalRatePercent,
      targetCoastAge: body.targetCoastAge,
    });

    res.json(resourceResponse(serialize(data), retirementLinks(), undefined, defaultMeta));
  })
);
