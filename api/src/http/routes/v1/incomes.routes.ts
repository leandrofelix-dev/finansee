import { Router } from "express";
import { buildIncomeData, recurrenceLabel } from "../../../domain/income/index.js";
import { prisma } from "../../../infrastructure/prisma/client.js";
import { incomeLinks } from "../../hateoas/resources.js";
import { collectionResponse, resourceResponse } from "../../hateoas/types.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { AppError } from "../../middleware/error-handler.js";
import { asyncHandler, paramId, serialize } from "../../utils/helpers.js";
import { getQueryString, textContains } from "../../utils/collection-filters.js";

export const incomesRouter = Router();

incomesRouter.use(requireAuth);

function presentIncome(income: Awaited<ReturnType<typeof prisma.income.findFirstOrThrow>>) {
  return {
    ...serialize(income),
    recurrenceLabel: recurrenceLabel(income),
  };
}

incomesRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const q = getQueryString(req, "q");
    const type = getQueryString(req, "type");

    const incomes = await prisma.income.findMany({
      where: {
        userId: req.user!.id,
        ...(q
          ? {
              OR: [{ description: textContains(q) }, { notes: textContains(q) }],
            }
          : {}),
        ...(type === "NONE"
          ? { isRecurring: false }
          : type
            ? { isRecurring: true, recurrenceType: type as "WEEKLY" | "BIWEEKLY" | "MONTHLY" | "YEARLY" }
            : {}),
      },
      orderBy: { date: "desc" },
    });
    res.json(
      collectionResponse(
        incomes.map(presentIncome),
        incomeLinks(),
        { count: incomes.length }
      )
    );
  })
);

incomesRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    let data;
    try {
      data = buildIncomeData(req.body);
    } catch (error) {
      throw new AppError(400, error instanceof Error ? error.message : "Invalid income data");
    }
    const income = await prisma.income.create({
      data: { ...data, userId: req.user!.id },
    });
    res.status(201).json(resourceResponse(presentIncome(income), incomeLinks(income.id)));
  })
);

incomesRouter.put(
  "/:id",
  asyncHandler(async (req, res) => {
    let data;
    try {
      data = buildIncomeData(req.body);
    } catch (error) {
      throw new AppError(400, error instanceof Error ? error.message : "Invalid income data");
    }
    const income = await prisma.income.update({
      where: { id: paramId(req.params.id), userId: req.user!.id },
      data,
    });
    res.json(resourceResponse(presentIncome(income), incomeLinks(income.id)));
  })
);

incomesRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await prisma.income.delete({ where: { id: paramId(req.params.id), userId: req.user!.id } });
    res.json(resourceResponse({ success: true }, incomeLinks()));
  })
);
