import { Router } from "express";
import { installmentPaymentLabel } from "../../../domain/installment/index.js";
import {
  buildProjection,
  getCalendarMonth,
  getFinancialSnapshot,
  getMonthlyCashflow,
} from "../../../domain/finance/index.js";
import { getPatrimonyTotals } from "../../../domain/patrimony/patrimony.js";
import { prisma } from "../../../infrastructure/prisma/client.js";
import { apiPath, defaultMeta, rootLinks, searchResultLinks } from "../../hateoas/resources.js";
import { link, resourceResponse } from "../../hateoas/types.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { AppError } from "../../middleware/error-handler.js";
import { presentDashboard } from "../../presenters/dashboard.js";
import { asyncHandler, serialize } from "../../utils/helpers.js";

export const aggregatesRouter = Router();

aggregatesRouter.get(
  "/dashboard",
  requireAuth,
  asyncHandler(async (req, res) => {
    const [snapshot, monthlyCashflow, patrimonyTotals] = await Promise.all([
      getFinancialSnapshot(req.user!.id),
      getMonthlyCashflow(req.user!.id),
      getPatrimonyTotals(req.user!.id),
    ]);

    res.json(
      resourceResponse(
        serialize(presentDashboard(snapshot, monthlyCashflow, patrimonyTotals)),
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
        prisma.movimentacao.findMany({
          where: { descricao: contains, usuarioId: userId },
          take: 6,
          orderBy: { data: "desc" },
          include: { categoria: true },
        }),
        prisma.categoria.findMany({ where: { nome: contains, usuarioId: userId }, take: 6, orderBy: { nome: "asc" } }),
        prisma.entrada.findMany({
          where: { descricao: contains, usuarioId: userId },
          take: 6,
          orderBy: { data: "desc" },
        }),
        prisma.cartao.findMany({ where: { nome: contains, usuarioId: userId }, take: 6, orderBy: { nome: "asc" } }),
        prisma.despesaFixa.findMany({
          where: { descricao: contains, usuarioId: userId },
          take: 6,
          orderBy: { diaVencimento: "asc" },
          include: { categoria: true },
        }),
        prisma.compraParcelada.findMany({
          where: { descricao: contains, usuarioId: userId },
          take: 6,
          orderBy: { dataInicio: "desc" },
          include: { cartao: true },
        }),
        prisma.faturaCartao.findMany({
          where: { cartao: { nome: contains }, usuarioId: userId },
          take: 6,
          orderBy: [{ ano: "desc" }, { mes: "desc" }],
          include: { cartao: true },
        }),
        prisma.divida.findMany({
          where: { descricao: contains, usuarioId: userId },
          take: 6,
          orderBy: { data: "desc" },
          include: { categoria: true },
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
        label: t.descricao,
        sublabel: t.categoria?.nome ?? (t.tipo === "ENTRADA" ? "Entrada" : "Compra"),
        resource: "transactions",
        resourceId: t.id,
        _links: searchResultLinks("transactions", t.id),
      })),
      ...categories.map((c) => ({
        id: `cat-${c.id}`,
        label: c.nome,
        sublabel: "Categoria",
        resource: "categories",
        resourceId: c.id,
        _links: searchResultLinks("categories", c.id),
      })),
      ...incomes.map((i) => ({
        id: `income-${i.id}`,
        label: i.descricao,
        sublabel: "Entrada",
        resource: "incomes",
        resourceId: i.id,
        _links: searchResultLinks("incomes", i.id),
      })),
      ...cards.map((c) => ({
        id: `card-${c.id}`,
        label: c.nome,
        sublabel: "Cartão",
        resource: "cards",
        resourceId: c.id,
        _links: searchResultLinks("cards", c.id),
      })),
      ...fixedExpenses.map((e) => ({
        id: `fixed-${e.id}`,
        label: e.descricao,
        sublabel: e.categoria.nome,
        resource: "fixed",
        resourceId: e.id,
        _links: searchResultLinks("fixed", e.id),
      })),
      ...installments.map((i) => ({
        id: `installment-${i.id}`,
        label: i.descricao,
        sublabel: installmentPaymentLabel(i),
        resource: "installments",
        resourceId: i.id,
        _links: searchResultLinks("installments", i.id),
      })),
      ...invoices.map((inv) => ({
        id: `invoice-${inv.id}`,
        label: `${inv.cartao.nome} ${String(inv.mes).padStart(2, "0")}/${inv.ano}`,
        sublabel: inv.status,
        resource: "invoices",
        resourceId: inv.id,
        _links: searchResultLinks("invoices", inv.id),
      })),
      ...debts.map((d) => ({
        id: `debt-${d.id}`,
        label: d.descricao,
        sublabel: d.categoria?.nome ?? "Dívida",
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
