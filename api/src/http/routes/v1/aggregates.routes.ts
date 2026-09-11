import { Router } from "express";
import { installmentPaymentLabel } from "../../../domain/installment/index.js";
import {
  getCalendarMonth,
  getFinancialSnapshot,
  getMonthlyCashflow,
} from "../../../domain/finance/index.js";
import { todayForPeriodView } from "../../../domain/finance/financial-period.js";
import { getPatrimonyTotals, listInvestmentPositions } from "../../../domain/patrimony/patrimony.js";
import { getReserveEvolution } from "../../../domain/patrimony/patrimony-movements.js";
import { getUserPreferences } from "../../../domain/user/preferences.js";
import { prisma } from "../../../infrastructure/prisma/client.js";
import { apiPath, defaultMeta, rootLinks, searchResultLinks } from "../../hateoas/resources.js";
import { link, resourceResponse } from "../../hateoas/types.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { AppError } from "../../middleware/error-handler.js";
import { presentDashboard } from "../../presenters/dashboard.js";
import { asyncHandler, serialize } from "../../utils/helpers.js";

function parseReferenceDate(value: unknown) {
  const raw = String(value ?? "").slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  if (!match) {
    throw new AppError(400, "Invalid referenceDate");
  }

  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12, 0, 0, 0);
  if (Number.isNaN(date.getTime())) {
    throw new AppError(400, "Invalid referenceDate");
  }

  return date;
}

export const aggregatesRouter = Router();

aggregatesRouter.get(
  "/dashboard",
  requireAuth,
  asyncHandler(async (req, res) => {
    const hasReferenceDate = Boolean(req.query.referenceDate);
    const referenceDate = hasReferenceDate ? parseReferenceDate(req.query.referenceDate) : new Date();
    const snapshot = await getFinancialSnapshot(req.user!.id, referenceDate);
    const reserveAsOf = todayForPeriodView(snapshot.period);
    const [monthlyCashflow, patrimonyTotals, reserveEvolution, investmentPositions, preferences, liveSnapshot] =
      await Promise.all([
        getMonthlyCashflow(req.user!.id),
        getPatrimonyTotals(req.user!.id, reserveAsOf),
        getReserveEvolution(req.user!.id),
        listInvestmentPositions(req.user!.id),
        getUserPreferences(req.user!.id),
        // Meta da reserva: sempre período atual (não acompanha projeções do período navegado).
        hasReferenceDate ? getFinancialSnapshot(req.user!.id, new Date()) : Promise.resolve(snapshot),
      ]);

    const referenceQuery =
      req.query.referenceDate && typeof req.query.referenceDate === "string"
        ? `?referenceDate=${encodeURIComponent(req.query.referenceDate.slice(0, 10))}`
        : "";

    res.json(
      resourceResponse(
        serialize(
          presentDashboard(
            snapshot,
            monthlyCashflow,
            patrimonyTotals,
            reserveEvolution,
            investmentPositions,
            preferences.emergencyReserveTargetMonths,
            preferences.emergencyReserveMarginPercent,
            liveSnapshot
          )
        ),
        {
          self: link(apiPath(`/dashboard${referenceQuery}`)),
          calendar: link(apiPath("/calendar")),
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
          include: { categoria: true, cartao: true },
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
          include: { cartao: true, categoria: true },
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

    type SearchCategoryMeta = { name: string; color: string; icon: string };
    type SearchCardMeta = { name: string; color: string };
    type SearchResultMeta = {
      category?: SearchCategoryMeta | null;
      card?: SearchCardMeta | null;
      invoiceMonth?: { month: number; year: number };
      invoiceStatus?: "ABERTA" | "FECHADA" | "PAGA";
      debtPaid?: boolean;
      transactionType?: "ENTRADA" | "COMPRA";
      paymentMethod?: string;
    };

    type SearchItem = {
      id: string;
      label: string;
      sublabel?: string;
      resource: string;
      resourceId: string;
      meta?: SearchResultMeta;
      _links: ReturnType<typeof searchResultLinks>;
    };

    function mapCategory(categoria: { nome: string; cor: string; icone: string }): SearchCategoryMeta {
      return { name: categoria.nome, color: categoria.cor, icon: categoria.icone };
    }

    function mapCard(cartao: { nome: string; cor: string }): SearchCardMeta {
      return { name: cartao.nome, color: cartao.cor };
    }

    const results: SearchItem[] = [
      ...transactions.map((t) => ({
        id: `tx-${t.id}`,
        label: t.descricao,
        sublabel: t.tipo === "ENTRADA" ? "Entrada" : "Compra",
        resource: "transactions",
        resourceId: t.id,
        meta: {
          transactionType: t.tipo,
          category: t.categoria ? mapCategory(t.categoria) : null,
          card: t.cartao ? mapCard(t.cartao) : null,
        },
        _links: searchResultLinks("transactions", t.id),
      })),
      ...categories.map((c) => ({
        id: `cat-${c.id}`,
        label: c.nome,
        resource: "categories",
        resourceId: c.id,
        meta: {
          category: mapCategory(c),
        },
        _links: searchResultLinks("categories", c.id),
      })),
      ...incomes.map((i) => ({
        id: `income-${i.id}`,
        label: i.descricao,
        resource: "incomes",
        resourceId: i.id,
        _links: searchResultLinks("incomes", i.id),
      })),
      ...cards.map((c) => ({
        id: `card-${c.id}`,
        label: c.nome,
        resource: "cards",
        resourceId: c.id,
        meta: {
          card: mapCard(c),
        },
        _links: searchResultLinks("cards", c.id),
      })),
      ...fixedExpenses.map((e) => ({
        id: `fixed-${e.id}`,
        label: e.descricao,
        resource: "fixed",
        resourceId: e.id,
        meta: {
          category: mapCategory(e.categoria),
        },
        _links: searchResultLinks("fixed", e.id),
      })),
      ...installments.map((i) => ({
        id: `installment-${i.id}`,
        label: i.descricao,
        resource: "installments",
        resourceId: i.id,
        meta: {
          category: mapCategory(i.categoria),
          card: i.cartao ? mapCard(i.cartao) : null,
          paymentMethod: installmentPaymentLabel(i),
        },
        _links: searchResultLinks("installments", i.id),
      })),
      ...invoices.map((inv) => ({
        id: `invoice-${inv.id}`,
        label: inv.cartao.nome,
        resource: "invoices",
        resourceId: inv.id,
        meta: {
          card: mapCard(inv.cartao),
          invoiceMonth: { month: inv.mes, year: inv.ano },
          invoiceStatus: inv.status,
        },
        _links: searchResultLinks("invoices", inv.id),
      })),
      ...debts.map((d) => ({
        id: `debt-${d.id}`,
        label: d.descricao,
        resource: "debts",
        resourceId: d.id,
        meta: {
          category: d.categoria ? mapCategory(d.categoria) : null,
          debtPaid: d.pago,
        },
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
