import { Router } from "express";
import { buildFixedExpenseData } from "../../../domain/fixed-expense/index.js";
import { recurrenceLabel } from "../../../domain/income/index.js";
import { getUserFinancialPeriod } from "../../../domain/user/preferences.js";
import { prisma } from "../../../infrastructure/prisma/client.js";
import { fixedExpenseLinks, fixedExpenseResource } from "../../hateoas/resources.js";
import { collectionResponse, resourceResponse } from "../../hateoas/types.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { AppError } from "../../middleware/error-handler.js";
import { createDespesaFixaSchema, updateDespesaFixaSchema } from "../../schemas/despesaFixa.schema.js";
import { asyncHandler, paramId, serialize, toBool } from "../../utils/helpers.js";
import { parseBody } from "../../utils/validate.js";
import { getQueryString, getQueryStringList, categoryIdFilter, textContains } from "../../utils/collection-filters.js";

export const fixedExpensesRouter = Router();

fixedExpensesRouter.use(requireAuth);

function presentFixedExpense(
  expense: Awaited<ReturnType<typeof prisma.despesaFixa.findFirstOrThrow>>
) {
  const { links, actions } = fixedExpenseResource(expense.id, expense.ativo);
  return { data: serialize(expense), links, actions };
}

function presentFixedExpenseItem(
  expense: Awaited<ReturnType<typeof prisma.despesaFixa.findFirstOrThrow>>
) {
  return {
    ...serialize(expense),
    recurrenceLabel: recurrenceLabel({
      recorrente: true,
      tipoRecorrencia: expense.tipoRecorrencia,
      diaRecorrencia: expense.diaRecorrencia ?? expense.diaVencimento,
      mesRecorrencia: expense.mesRecorrencia,
      data: expense.dataInicio,
      dataFim: expense.dataFim,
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

    const fixedExpenses = await prisma.despesaFixa.findMany({
      where: {
        usuarioId: req.user!.id,
        ...categoryIdFilter(categoryIds),
        ...(active === "true" ? { ativo: true } : active === "false" ? { ativo: false } : {}),
        ...(q
          ? {
              OR: [{ descricao: textContains(q) }, { categoria: { nome: textContains(q) } }],
            }
          : {}),
      },
      orderBy: { diaVencimento: "asc" },
      include: {
        categoria: true,
        pagamentos: {
          where: { mes: paymentKey.month, ano: paymentKey.year },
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
      data = buildFixedExpenseData(parseBody(createDespesaFixaSchema, req.body));
    } catch (error) {
      throw new AppError(400, error instanceof Error ? error.message : "Invalid fixed expense data");
    }
    const fixedExpense = await prisma.despesaFixa.create({
      data: { ...data, usuarioId: req.user!.id },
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
      data = buildFixedExpenseData(parseBody(updateDespesaFixaSchema, req.body));
    } catch (error) {
      throw new AppError(400, error instanceof Error ? error.message : "Invalid fixed expense data");
    }
    const fixedExpense = await prisma.despesaFixa.update({
      where: { id: paramId(req.params.id), usuarioId: req.user!.id },
      data,
    });
    const { data: body, links, actions } = presentFixedExpense(fixedExpense);
    res.json({ data: body, _links: links, ...(actions.length ? { _actions: actions } : {}) });
  })
);

fixedExpensesRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await prisma.despesaFixa.delete({ where: { id: paramId(req.params.id), usuarioId: req.user!.id } });
    res.json(resourceResponse({ success: true }, fixedExpenseLinks()));
  })
);

fixedExpensesRouter.put(
  "/:id/payments",
  asyncHandler(async (req, res) => {
    const { paymentKey } = await getUserFinancialPeriod(req.user!.id);
    const mes =
      req.body.mes !== undefined && req.body.mes !== ""
        ? Number.parseInt(String(req.body.mes), 10)
        : paymentKey.month;
    const ano =
      req.body.ano !== undefined && req.body.ano !== ""
        ? Number.parseInt(String(req.body.ano), 10)
        : paymentKey.year;
    const pago = toBool(req.body.pago ?? req.body.isPaid);

    if (mes < 1 || mes > 12 || ano < 2000) {
      throw new AppError(400, "Invalid payment period");
    }

    const fixedExpense = await prisma.despesaFixa.findFirst({
      where: { id: paramId(req.params.id), usuarioId: req.user!.id },
    });
    if (!fixedExpense) {
      throw new AppError(404, "Not Found");
    }

    const payment = await prisma.pagamentoDespesaFixa.upsert({
      where: {
        despesaFixaId_mes_ano: {
          despesaFixaId: paramId(req.params.id),
          mes,
          ano,
        },
      },
      create: {
        despesaFixaId: paramId(req.params.id),
        mes,
        ano,
        pago,
        pagoEm: pago ? new Date() : null,
      },
      update: {
        pago,
        pagoEm: pago ? new Date() : null,
      },
    });

    const { links, actions } = fixedExpenseResource(fixedExpense.id, fixedExpense.ativo);
    res.json({
      data: serialize(payment),
      _links: links,
      ...(actions.length ? { _actions: actions } : {}),
    });
  })
);
