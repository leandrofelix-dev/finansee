import { Router } from "express";
import { defaultMeta, rootLinks } from "../../hateoas/resources.js";
import { link, resourceResponse } from "../../hateoas/types.js";
import { asyncHandler, serialize } from "../../utils/helpers.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { AppError } from "../../middleware/error-handler.js";
import { getSessionUser } from "../../../infrastructure/auth/session.js";
import { getUserFinancialPeriod, getUserPreferences, updateUserPreferences, type UserPreferences } from "../../../domain/user/preferences.js";
import { fetchMinimumWage, fetchSelic } from "../../../domain/retirement/index.js";
import { openapiSpec } from "./openapi.js";

function preferencesPayload(
  preferences: UserPreferences,
  period: Awaited<ReturnType<typeof getUserFinancialPeriod>>,
  salarioMinimo?: Awaited<ReturnType<typeof fetchMinimumWage>>,
  selic?: Awaited<ReturnType<typeof fetchSelic>>
) {
  return {
    ...preferences,
    periodLabel: period.label,
    period: {
      start: period.period.start.toISOString(),
      end: period.period.end.toISOString(),
    },
    ...(salarioMinimo ? { salarioMinimo } : {}),
    ...(selic ? { selic } : {}),
  };
}

export const meRouter = Router();

meRouter.get(
  "/me",
  asyncHandler(async (req, res) => {
    const user = await getSessionUser(req);
    if (!user) {
      return res.status(401).json({
        type: "about:blank",
        title: "Unauthorized",
        status: 401,
        detail: "Authentication required",
      });
    }

    const role = (user as { role?: string }).role ?? "user";
    const isAdmin = role === "admin";

    const links: Record<string, ReturnType<typeof link>> = isAdmin
      ? {
          self: link("/api/v1"),
          me: link("/api/v1/me"),
          auth: link("/api/v1/auth"),
          adminUsers: link("/api/v1/admin/users"),
        }
      : {
          ...rootLinks(),
          preferences: link("/api/v1/me/preferences"),
        };

    res.json(
      resourceResponse(
        serialize({ id: user.id, name: user.name, email: user.email, image: user.image, role }),
        links,
        undefined,
        defaultMeta
      )
    );
  })
);

meRouter.get(
  "/me/preferences",
  requireAuth,
  asyncHandler(async (req, res) => {
    const [preferences, period, salarioMinimo, selic] = await Promise.all([
      getUserPreferences(req.user!.id),
      getUserFinancialPeriod(req.user!.id),
      fetchMinimumWage(),
      fetchSelic(),
    ]);
    res.json(
      resourceResponse(serialize(preferencesPayload(preferences, period, salarioMinimo, selic)), {
        self: link("/api/v1/me/preferences"),
        update: link("/api/v1/me/preferences", "PUT"),
        me: link("/api/v1/me"),
      })
    );
  })
);

meRouter.put(
  "/me/preferences",
  requireAuth,
  asyncHandler(async (req, res) => {
    const {
      financialPeriodStartDay,
      emergencyReserveTargetMonths,
      emergencyReserveMarginPercent,
      accentColor,
      birthDate,
      retirementAge,
      plannedMonthlyContribution,
      plannedReserveContribution,
      desiredMonthlyIncome,
      realReturnRatePercent,
      withdrawalRatePercent,
      targetCoastAge,
    } = req.body;

    if (
      financialPeriodStartDay === undefined &&
      emergencyReserveTargetMonths === undefined &&
      emergencyReserveMarginPercent === undefined &&
      accentColor === undefined &&
      birthDate === undefined &&
      retirementAge === undefined &&
      plannedMonthlyContribution === undefined &&
      plannedReserveContribution === undefined &&
      desiredMonthlyIncome === undefined &&
      realReturnRatePercent === undefined &&
      withdrawalRatePercent === undefined &&
      targetCoastAge === undefined
    ) {
      throw new AppError(
        400,
        "Informe ao menos uma preferência para atualizar"
      );
    }

    try {
      const updated = await updateUserPreferences(req.user!.id, {
        financialPeriodStartDay:
          financialPeriodStartDay === undefined
            ? undefined
            : Number.parseInt(String(financialPeriodStartDay), 10),
        emergencyReserveTargetMonths:
          emergencyReserveTargetMonths === undefined
            ? undefined
            : Number.parseInt(String(emergencyReserveTargetMonths), 10),
        emergencyReserveMarginPercent:
          emergencyReserveMarginPercent === undefined
            ? undefined
            : Number.parseInt(String(emergencyReserveMarginPercent), 10),
        accentColor:
          accentColor === undefined
            ? undefined
            : accentColor === null || accentColor === ""
              ? null
              : String(accentColor),
        birthDate:
          birthDate === undefined
            ? undefined
            : birthDate === null || birthDate === ""
              ? null
              : String(birthDate).slice(0, 10),
        retirementAge:
          retirementAge === undefined ? undefined : Number.parseInt(String(retirementAge), 10),
        plannedMonthlyContribution:
          plannedMonthlyContribution === undefined
            ? undefined
            : Number.parseFloat(String(plannedMonthlyContribution)),
        plannedReserveContribution:
          plannedReserveContribution === undefined
            ? undefined
            : Number.parseFloat(String(plannedReserveContribution)),
        desiredMonthlyIncome:
          desiredMonthlyIncome === undefined
            ? undefined
            : Number.parseFloat(String(desiredMonthlyIncome)),
        realReturnRatePercent:
          realReturnRatePercent === undefined
            ? undefined
            : Number.parseFloat(String(realReturnRatePercent)),
        withdrawalRatePercent:
          withdrawalRatePercent === undefined
            ? undefined
            : Number.parseFloat(String(withdrawalRatePercent)),
        targetCoastAge:
          targetCoastAge === undefined
            ? undefined
            : targetCoastAge === null || targetCoastAge === ""
              ? null
              : Number.parseInt(String(targetCoastAge), 10),
      });
      const period = await getUserFinancialPeriod(req.user!.id);
      res.json(
        resourceResponse(serialize(preferencesPayload(updated, period)), {
          self: link("/api/v1/me/preferences"),
          me: link("/api/v1/me"),
        })
      );
    } catch (error) {
      throw new AppError(400, error instanceof Error ? error.message : "Invalid preferences");
    }
  })
);

meRouter.get("/openapi.json", (_req, res) => {
  res.json(openapiSpec);
});
