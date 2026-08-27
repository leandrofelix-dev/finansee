import { Router } from "express";
import { defaultMeta, rootLinks } from "../../hateoas/resources.js";
import { link, resourceResponse } from "../../hateoas/types.js";
import { asyncHandler, serialize } from "../../utils/helpers.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { AppError } from "../../middleware/error-handler.js";
import { getSessionUser } from "../../../infrastructure/auth/session.js";
import {
  getUserFinancialPeriod,
  getUserPreferences,
  updateUserPreferences,
  type UserPreferences,
} from "../../../domain/user/preferences.js";
import { openapiSpec } from "./openapi.js";

function preferencesPayload(
  preferences: UserPreferences,
  period: Awaited<ReturnType<typeof getUserFinancialPeriod>>
) {
  return {
    financialPeriodStartDay: preferences.financialPeriodStartDay,
    emergencyReserveTargetMonths: preferences.emergencyReserveTargetMonths,
    emergencyReserveMarginPercent: preferences.emergencyReserveMarginPercent,
    accentColor: preferences.accentColor,
    periodLabel: period.label,
    period: {
      start: period.period.start.toISOString(),
      end: period.period.end.toISOString(),
    },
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
    const [preferences, period] = await Promise.all([
      getUserPreferences(req.user!.id),
      getUserFinancialPeriod(req.user!.id),
    ]);
    res.json(
      resourceResponse(serialize(preferencesPayload(preferences, period)), {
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
    } = req.body;

    if (
      financialPeriodStartDay === undefined &&
      emergencyReserveTargetMonths === undefined &&
      emergencyReserveMarginPercent === undefined &&
      accentColor === undefined
    ) {
      throw new AppError(
        400,
        "Informe financialPeriodStartDay, emergencyReserveTargetMonths, emergencyReserveMarginPercent e/ou accentColor"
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
      });
      const period = await getUserFinancialPeriod(req.user!.id);
      res.json(
        resourceResponse(
          serialize(
            preferencesPayload(
              {
                financialPeriodStartDay: updated.financialPeriodStartDay,
                emergencyReserveTargetMonths: updated.emergencyReserveTargetMonths,
                emergencyReserveMarginPercent: updated.emergencyReserveMarginPercent,
                accentColor: updated.accentColor,
              },
              period
            )
          ),
          {
            self: link("/api/v1/me/preferences"),
            me: link("/api/v1/me"),
          }
        )
      );
    } catch (error) {
      throw new AppError(400, error instanceof Error ? error.message : "Invalid preferences");
    }
  })
);

meRouter.get("/openapi.json", (_req, res) => {
  res.json(openapiSpec);
});
