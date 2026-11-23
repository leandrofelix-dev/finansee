import { Router } from "express";
import { prisma } from "../../../infrastructure/prisma/client.js";
import { transactionLinks } from "../../hateoas/resources.js";
import { collectionResponse, resourceResponse } from "../../hateoas/types.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { AppError } from "../../middleware/error-handler.js";
import { createMovimentacaoSchema, updateMovimentacaoSchema } from "../../schemas/movimentacao.schema.js";
import { asyncHandler, optionalId, paramId, serialize, toBool } from "../../utils/helpers.js";
import { parseBodyDate } from "../../utils/dates.js";
import { parseBody } from "../../utils/validate.js";
import { getQueryString, getQueryStringList, categoryIdFilter, textContains } from "../../utils/collection-filters.js";
import { recalculateInvoicesForCardChargeChange } from "../../../domain/invoice/recalculate.js";

export const transactionsRouter = Router();

transactionsRouter.use(requireAuth);

transactionsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const miscOnly = toBool(req.query.miscOnly);
    const q = getQueryString(req, "q");
    const type = getQueryString(req, "type");
    const categoryIds = getQueryStringList(req, "categoryId");
    const cardId = getQueryString(req, "cardId");
    const month = transactionMonthFilter(getQueryString(req, "month"));

    const transactions = await prisma.movimentacao.findMany({
      where: {
        usuarioId: req.user!.id,
        ...(miscOnly ? { compraParceladaId: null } : {}),
        ...(type ? { tipo: type as "ENTRADA" | "SAIDA" } : {}),
        ...categoryIdFilter(categoryIds),
        ...(cardId ? { cartaoId: cardId } : {}),
        ...month,
        ...(q
          ? {
              OR: [
                { descricao: textContains(q) },
                { categoria: { nome: textContains(q) } },
                { cartao: { nome: textContains(q) } },
              ],
            }
          : {}),
      },
      orderBy: { data: "desc" },
      include: { categoria: true, cartao: true },
    });
    res.json(
      collectionResponse(serialize(transactions), transactionLinks(), { count: transactions.length })
    );
  })
);

const MOVIMENTACAO_TIPO: Record<string, "ENTRADA" | "SAIDA"> = {
  ENTRADA: "ENTRADA",
  SAIDA: "SAIDA",
  INCOME: "ENTRADA",
  EXPENSE: "SAIDA",
};

function transactionMonthFilter(month: string | undefined) {
  const match = /^(\d{4})-(\d{2})$/.exec(month ?? "");
  if (!match) {
    return {};
  }

  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  if (!Number.isInteger(year) || monthIndex < 0 || monthIndex > 11) {
    return {};
  }

  return {
    data: {
      gte: new Date(year, monthIndex, 1, 0, 0, 0, 0),
      lt: new Date(year, monthIndex + 1, 1, 0, 0, 0, 0),
    },
  };
}

function normalizeMovimentacaoTipo(tipo: string) {
  const normalized = MOVIMENTACAO_TIPO[tipo.toUpperCase()];
  if (!normalized) {
    throw new AppError(400, "Invalid transaction type");
  }
  return normalized;
}

transactionsRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const { descricao, valor, data, tipo, categoriaId, cartaoId, compraParceladaId } = parseBody(
      createMovimentacaoSchema,
      req.body
    );
    if (compraParceladaId) {
      throw new AppError(400, "Misc transactions cannot be linked to installments");
    }
    const transaction = await prisma.movimentacao.create({
      data: {
        usuarioId: req.user!.id,
        descricao,
        valor: Number.parseFloat(String(valor)),
        data: parseBodyDate(data),
        tipo: normalizeMovimentacaoTipo(tipo),
        categoriaId: optionalId(categoriaId),
        cartaoId: optionalId(cartaoId),
        compraParceladaId: null,
      },
    });
    if (transaction.cartaoId && transaction.tipo === "SAIDA") {
      await recalculateInvoicesForCardChargeChange(req.user!.id, [transaction.cartaoId], [transaction.data]);
    }
    res.status(201).json(resourceResponse(serialize(transaction), transactionLinks(transaction.id)));
  })
);

transactionsRouter.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const { descricao, valor, data, tipo, categoriaId, cartaoId, compraParceladaId } = parseBody(
      updateMovimentacaoSchema,
      req.body
    );
    if (compraParceladaId) {
      throw new AppError(400, "Misc transactions cannot be linked to installments");
    }
    const existing = await prisma.movimentacao.findFirst({
      where: { id: paramId(req.params.id), usuarioId: req.user!.id },
      select: { cartaoId: true, data: true },
    });
    const transaction = await prisma.movimentacao.update({
      where: { id: paramId(req.params.id), usuarioId: req.user!.id },
      data: {
        descricao,
        valor: Number.parseFloat(String(valor)),
        data: parseBodyDate(data),
        tipo: normalizeMovimentacaoTipo(tipo),
        categoriaId: optionalId(categoriaId),
        cartaoId: optionalId(cartaoId),
        compraParceladaId: null,
      },
    });
    await recalculateInvoicesForCardChargeChange(
      req.user!.id,
      [existing?.cartaoId, transaction.cartaoId],
      [existing?.data, transaction.data].filter((date): date is Date => date instanceof Date)
    );
    res.json(resourceResponse(serialize(transaction), transactionLinks(transaction.id)));
  })
);

transactionsRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const existing = await prisma.movimentacao.findFirst({
      where: { id: paramId(req.params.id), usuarioId: req.user!.id },
      select: { cartaoId: true, data: true, tipo: true },
    });
    await prisma.movimentacao.delete({ where: { id: paramId(req.params.id), usuarioId: req.user!.id } });
    if (existing?.cartaoId && existing.tipo === "SAIDA") {
      await recalculateInvoicesForCardChargeChange(req.user!.id, [existing.cartaoId], [existing.data]);
    }
    res.json(resourceResponse({ success: true }, transactionLinks()));
  })
);
