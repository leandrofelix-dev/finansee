import { Router } from "express";
import { defaultMeta, rootLinks } from "../../hateoas/resources.js";
import { link, resourceResponse } from "../../hateoas/types.js";
import { asyncHandler, serialize } from "../../utils/helpers.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { AppError } from "../../middleware/error-handler.js";
import { getSessionUser } from "../../../infrastructure/auth/session.js";
import {
  getUserFinancialPeriod,
  updateUserFinancialPeriodStartDay,
} from "../../../domain/user/preferences.js";
import { openapiSpec } from "./openapi.js";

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

    res.json(
      resourceResponse(
        serialize({ id: user.id, name: user.name, email: user.email, image: user.image }),
        {
          ...rootLinks(),
          preferences: link("/api/v1/me/preferences"),
        },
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
    const period = await getUserFinancialPeriod(req.user!.id);
    res.json(
      resourceResponse(
        serialize({
          financialPeriodStartDay: period.startDay,
          periodLabel: period.label,
          period: {
            start: period.period.start.toISOString(),
            end: period.period.end.toISOString(),
          },
        }),
        {
          self: link("/api/v1/me/preferences"),
          update: link("/api/v1/me/preferences", "PUT"),
          me: link("/api/v1/me"),
        }
      )
    );
  })
);

meRouter.put(
  "/me/preferences",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { financialPeriodStartDay } = req.body;
    if (financialPeriodStartDay === undefined) {
      throw new AppError(400, "financialPeriodStartDay is required");
    }

    try {
      const updated = await updateUserFinancialPeriodStartDay(
        req.user!.id,
        Number.parseInt(String(financialPeriodStartDay), 10)
      );
      const period = await getUserFinancialPeriod(req.user!.id);
      res.json(
        resourceResponse(
          serialize({
            financialPeriodStartDay: updated.financialPeriodStartDay,
            periodLabel: period.label,
            period: {
              start: period.period.start.toISOString(),
              end: period.period.end.toISOString(),
            },
          }),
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
