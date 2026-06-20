import { Router } from "express";
import { buildFixedExpenseData } from "../../../domain/fixed-expense/index.js";
import { recurrenceLabel } from "../../../domain/income/index.js";
import { getUserFinancialPeriod } from "../../../domain/user/preferences.js";
import { prisma } from "../../../infrastructure/prisma/client.js";
import { fixedExpenseLinks, fixedExpenseResource } from "../../hateoas/resources.js";
import { collectionResponse, resourceResponse } from "../../hateoas/types.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { AppError } from "../../middleware/error-handler.js";
import { asyncHandler, paramId, serialize, toBool } from "../../utils/helpers.js";
import { getQueryString, getQueryStringList, categoryIdFilter, textContains } from "../../utils/collection-filters.js";

export const fixedExpensesRouter = Router();

fixedExpensesRouter.use(requireAuth);

function presentFixedExpense(
  expense: Awaited<ReturnType<typeof prisma.fixedExpense.findFirstOrThrow>>
) {
  const { links, actions } = fixedExpenseResource(expense.id, expense.isActive);
  return { data: serialize(expense), links, actions };
}

function presentFixedExpenseItem(
  expense: Awaited<ReturnType<typeof prisma.fixedExpense.findFirstOrThrow>>
) {
  return {
    ...serialize(expense),
    recurrenceLabel: recurrenceLabel({
      isRecurring: true,
      recurrenceType: expense.recurrenceType,
      recurrenceDay: expense.recurrenceDay ?? expense.dueDay,
      recurrenceMonth: expense.recurrenceMonth,
      date: expense.startDate,
      endDate: expense.endDate,
    }),
  };
}

fixedExpensesRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const { paymentKey } = await getUserFinancialPeriod(req.user!.id);
    const q = getQueryString(req, "q");
    const categoryIds = getQueryStringList(req, "categoryId");
    const active = getQueryString(req, "active");

    const fixedExpenses = await prisma.fixedExpense.findMany({
      where: {
        userId: req.user!.id,
        ...categoryIdFilter(categoryIds),
        ...(active === "true" ? { isActive: true } : active === "false" ? { isActive: false } : {}),
        ...(q
          ? {
              OR: [{ description: textContains(q) }, { category: { name: textContains(q) } }],
            }
          : {}),
      },
      orderBy: { dueDay: "asc" },
      include: {
        category: true,
        payments: {
          where: { month: paymentKey.month, year: paymentKey.year },
        },
      },
    });
    res.json(
      collectionResponse(
        fixedExpenses.map(presentFixedExpenseItem),
        fixedExpenseLinks(),
        { count: fixedExpenses.length }
      )
    );
  })
);

fixedExpensesRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    let data;
    try {
      data = buildFixedExpenseData(req.body);
    } catch (error) {
      throw new AppError(400, error instanceof Error ? error.message : "Invalid fixed expense data");
    }
    const fixedExpense = await prisma.fixedExpense.create({
      data: { ...data, userId: req.user!.id },
    });
    const { data: body, links, actions } = presentFixedExpense(fixedExpense);
    res.status(201).json({ data: body, _links: links, ...(actions.length ? { _actions: actions } : {}) });
  })
);

fixedExpensesRouter.put(
  "/:id",
  asyncHandler(async (req, res) => {
    let data;
    try {
      data = buildFixedExpenseData(req.body);
    } catch (error) {
      throw new AppError(400, error instanceof Error ? error.message : "Invalid fixed expense data");
    }
    const fixedExpense = await prisma.fixedExpense.update({
      where: { id: paramId(req.params.id), userId: req.user!.id },
      data,
    });
    const { data: body, links, actions } = presentFixedExpense(fixedExpense);
    res.json({ data: body, _links: links, ...(actions.length ? { _actions: actions } : {}) });
  })
);

fixedExpensesRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await prisma.fixedExpense.delete({ where: { id: paramId(req.params.id), userId: req.user!.id } });
    res.json(resourceResponse({ success: true }, fixedExpenseLinks()));
  })
);

fixedExpensesRouter.put(
  "/:id/payments",
  asyncHandler(async (req, res) => {
    const { paymentKey } = await getUserFinancialPeriod(req.user!.id);
    const month =
      req.body.month !== undefined && req.body.month !== ""
        ? Number.parseInt(String(req.body.month), 10)
        : paymentKey.month;
    const year =
      req.body.year !== undefined && req.body.year !== ""
        ? Number.parseInt(String(req.body.year), 10)
        : paymentKey.year;
    const isPaid = toBool(req.body.isPaid);

    if (month < 1 || month > 12 || year < 2000) {
      throw new AppError(400, "Invalid payment period");
    }

    const fixedExpense = await prisma.fixedExpense.findFirst({
      where: { id: paramId(req.params.id), userId: req.user!.id },
    });
    if (!fixedExpense) {
      throw new AppError(404, "Not Found");
    }

    const payment = await prisma.fixedExpensePayment.upsert({
      where: {
        fixedExpenseId_month_year: {
          fixedExpenseId: paramId(req.params.id),
          month,
          year,
        },
      },
      create: {
        fixedExpenseId: paramId(req.params.id),
        month,
        year,
        isPaid,
        paidAt: isPaid ? new Date() : null,
      },
      update: {
        isPaid,
        paidAt: isPaid ? new Date() : null,
      },
    });

    const { links, actions } = fixedExpenseResource(fixedExpense.id, fixedExpense.isActive);
    res.json({
      data: serialize(payment),
      _links: links,
      ...(actions.length ? { _actions: actions } : {}),
    });
  })
);
