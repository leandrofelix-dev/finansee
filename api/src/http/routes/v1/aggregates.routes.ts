import { Router } from "express";
import { installmentPaymentLabel } from "../../../domain/installment/index.js";
import {
  buildProjection,
  getCalendarMonth,
  getFinancialSnapshot,
  getMonthlyCashflow,
} from "../../../domain/finance/index.js";
import { prisma } from "../../../infrastructure/prisma/client.js";
import { apiPath, defaultMeta, rootLinks, searchResultLinks } from "../../hateoas/resources.js";
import { link, resourceResponse } from "../../hateoas/types.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { AppError } from "../../middleware/error-handler.js";
import { asyncHandler, serialize } from "../../utils/helpers.js";

export const aggregatesRouter = Router();

aggregatesRouter.get(
  "/dashboard",
  requireAuth,
  asyncHandler(async (req, res) => {
    const [snapshot, monthlyCashflow] = await Promise.all([
      getFinancialSnapshot(req.user!.id),
      getMonthlyCashflow(req.user!.id),
    ]);

    res.json(
      resourceResponse(
        serialize({
          month: {
            start: snapshot.month.start.toISOString(),
            end: snapshot.month.end.toISOString(),
          },
          period: {
            start: snapshot.period.start.toISOString(),
            end: snapshot.period.end.toISOString(),
            label: snapshot.periodLabel,
            startDay: snapshot.financialPeriodStartDay,
          },
          daysRemaining: snapshot.daysRemaining,
          totals: {
            spendableIncome: snapshot.spendableIncome,
            incomeToDate: snapshot.incomeToDate,
            fixedProjected: snapshot.fixedProjected,
            installmentProjected: snapshot.installmentProjected,
            remainingInstallment: snapshot.remainingInstallment,
            debtProjected: snapshot.debtProjected,
            invoiceProjected: snapshot.invoiceProjected,
            outflowToDate: snapshot.outflowToDate,
            balanceNow: snapshot.balanceNow,
            projectedMonthEnd: snapshot.projectedMonthEnd,
            availableForMisc: snapshot.availableForMisc,
            miscDailyAllowance: snapshot.miscDailyAllowance,
            miscSpentToDate: snapshot.miscSpentToDate,
          },
          healthyDailySpend: snapshot.healthyDailySpend,
          workflowSteps: snapshot.workflowSteps,
          categoryAllocations: snapshot.categoryAllocations,
          monthlyDebts: snapshot.monthlyDebts,
          invoices: snapshot.invoices,
          recentTransactions: snapshot.transactions
            .filter((transaction) => !transaction.installmentId)
            .slice(0, 8),
          monthlyCashflow,
        }),
        {
          self: link(apiPath("/dashboard")),
          calendar: link(apiPath("/calendar")),
          projections: link(apiPath("/projections")),
          me: link(apiPath("/me")),
        },
        undefined,
        defaultMeta
      )
    );
  })
);

aggregatesRouter.get(
  "/calendar",
  requireAuth,
  asyncHandler(async (req, res) => {
    const yearParam = req.query.year;
    const monthParam = req.query.month;
    const now = new Date();
    const year = yearParam ? Number.parseInt(String(yearParam), 10) : now.getFullYear();
    const month = monthParam ? Number.parseInt(String(monthParam), 10) : now.getMonth() + 1;

    if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
      throw new AppError(400, "Invalid year or month");
    }

    const data = await getCalendarMonth(req.user!.id, year, month);
    res.json(
      resourceResponse(serialize(data), {
        self: link(apiPath(`/calendar?year=${year}&month=${month}`)),
        dashboard: link(apiPath("/dashboard")),
      })
    );
  })
);

aggregatesRouter.get(
  "/projections",
  requireAuth,
  asyncHandler(async (req, res) => {
    const target = req.query.targetDate;
    const targetDate = target
      ? new Date(String(target))
      : new Date(new Date().setMonth(new Date().getMonth() + 3));

    if (Number.isNaN(targetDate.getTime())) {
      throw new AppError(400, "Invalid targetDate");
    }

    try {
      const projection = await buildProjection(req.user!.id, targetDate);
      res.json(
        resourceResponse(serialize(projection), {
          self: link(apiPath(`/projections?targetDate=${targetDate.toISOString()}`)),
          dashboard: link(apiPath("/dashboard")),
        })
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : "Internal Server Error";
      if (message.includes("future")) {
        throw new AppError(400, message);
      }
      throw error;
    }
  })
);

aggregatesRouter.get(
  "/search",
  requireAuth,
  asyncHandler(async (req, res) => {
    const query = String(req.query.q ?? "").trim().toLowerCase();
    if (!query) {
      return res.json(
        resourceResponse([], {
          ...rootLinks(),
          self: link(apiPath("/search")),
        })
      );
    }

    const contains = { contains: query, mode: "insensitive" as const };
    const userId = req.user!.id;

    const [transactions, categories, incomes, cards, fixedExpenses, installments, invoices, debts] =
      await Promise.all([
        prisma.transaction.findMany({
          where: { description: contains, userId },
          take: 6,
          orderBy: { date: "desc" },
          include: { category: true },
        }),
        prisma.category.findMany({ where: { name: contains, userId }, take: 6, orderBy: { name: "asc" } }),
        prisma.income.findMany({
          where: { description: contains, userId },
          take: 6,
          orderBy: { date: "desc" },
        }),
        prisma.card.findMany({ where: { name: contains, userId }, take: 6, orderBy: { name: "asc" } }),
        prisma.fixedExpense.findMany({
          where: { description: contains, userId },
          take: 6,
          orderBy: { dueDay: "asc" },
          include: { category: true },
        }),
        prisma.installment.findMany({
          where: { description: contains, userId },
          take: 6,
          orderBy: { startDate: "desc" },
          include: { card: true },
        }),
        prisma.cardInvoice.findMany({
          where: { card: { name: contains }, userId },
          take: 6,
          orderBy: [{ year: "desc" }, { month: "desc" }],
          include: { card: true },
        }),
        prisma.debt.findMany({
          where: { description: contains, userId },
          take: 6,
          orderBy: { date: "desc" },
          include: { category: true },
        }),
      ]);

    type SearchItem = {
      id: string;
      label: string;
      sublabel?: string;
      resource: string;
      resourceId: string;
      _links: ReturnType<typeof searchResultLinks>;
    };

    const results: SearchItem[] = [
      ...transactions.map((t) => ({
        id: `tx-${t.id}`,
        label: t.description,
        sublabel: t.category?.name ?? (t.type === "INFLOW" ? "Entrada" : "Compra"),
        resource: "transactions",
        resourceId: t.id,
        _links: searchResultLinks("transactions", t.id),
      })),
      ...categories.map((c) => ({
        id: `cat-${c.id}`,
        label: c.name,
        sublabel: "Categoria",
        resource: "categories",
        resourceId: c.id,
        _links: searchResultLinks("categories", c.id),
      })),
      ...incomes.map((i) => ({
        id: `income-${i.id}`,
        label: i.description,
        sublabel: "Entrada",
        resource: "incomes",
        resourceId: i.id,
        _links: searchResultLinks("incomes", i.id),
      })),
      ...cards.map((c) => ({
        id: `card-${c.id}`,
        label: c.name,
        sublabel: "Cartão",
        resource: "cards",
        resourceId: c.id,
        _links: searchResultLinks("cards", c.id),
      })),
      ...fixedExpenses.map((e) => ({
        id: `fixed-${e.id}`,
        label: e.description,
        sublabel: e.category.name,
        resource: "fixed",
        resourceId: e.id,
        _links: searchResultLinks("fixed", e.id),
      })),
      ...installments.map((i) => ({
        id: `installment-${i.id}`,
        label: i.description,
        sublabel: installmentPaymentLabel(i),
        resource: "installments",
        resourceId: i.id,
        _links: searchResultLinks("installments", i.id),
      })),
      ...invoices.map((inv) => ({
        id: `invoice-${inv.id}`,
        label: `${inv.card.name} ${String(inv.month).padStart(2, "0")}/${inv.year}`,
        sublabel: inv.status,
        resource: "invoices",
        resourceId: inv.id,
        _links: searchResultLinks("invoices", inv.id),
      })),
      ...debts.map((d) => ({
        id: `debt-${d.id}`,
        label: d.description,
        sublabel: d.category?.name ?? "Dívida",
        resource: "debts",
        resourceId: d.id,
        _links: searchResultLinks("debts", d.id),
      })),
    ].slice(0, 12);

    res.json(
      resourceResponse(results, {
        ...rootLinks(),
        self: link(apiPath(`/search?q=${encodeURIComponent(query)}`)),
      })
    );
  })
);
