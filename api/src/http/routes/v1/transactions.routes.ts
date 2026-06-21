import { Router } from "express";
import { prisma } from "../../../infrastructure/prisma/client.js";
import { transactionLinks } from "../../hateoas/resources.js";
import { collectionResponse, resourceResponse } from "../../hateoas/types.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { AppError } from "../../middleware/error-handler.js";
import { asyncHandler, optionalId, paramId, serialize, toBool } from "../../utils/helpers.js";
import { getQueryString, getQueryStringList, categoryIdFilter, textContains } from "../../utils/collection-filters.js";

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

    const transactions = await prisma.transaction.findMany({
      where: {
        userId: req.user!.id,
        ...(miscOnly ? { installmentId: null } : {}),
        ...(type ? { type: type as "INFLOW" | "OUTFLOW" } : {}),
        ...categoryIdFilter(categoryIds),
        ...(cardId ? { cardId } : {}),
        ...(q
          ? {
              OR: [
                { description: textContains(q) },
                { category: { name: textContains(q) } },
                { card: { name: textContains(q) } },
              ],
            }
          : {}),
      },
      orderBy: { date: "desc" },
      include: { category: true, card: true },
    });
    res.json(
      collectionResponse(serialize(transactions), transactionLinks(), { count: transactions.length })
    );
  })
);

transactionsRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const { description, amount, date, type, categoryId, cardId, installmentId } = req.body;
    if (!description || amount === undefined || !date || !type) {
      throw new AppError(400, "Missing required fields");
    }
    if (installmentId) {
      throw new AppError(400, "Misc transactions cannot be linked to installments");
    }
    const transaction = await prisma.transaction.create({
      data: {
        userId: req.user!.id,
        description,
        amount: Number.parseFloat(String(amount)),
        date: new Date(date),
        type,
        categoryId: optionalId(categoryId),
        cardId: optionalId(cardId),
        installmentId: null,
      },
    });
    res.status(201).json(resourceResponse(serialize(transaction), transactionLinks(transaction.id)));
  })
);

transactionsRouter.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const { description, amount, date, type, categoryId, cardId, installmentId } = req.body;
    if (!description || amount === undefined || !date || !type) {
      throw new AppError(400, "Missing required fields");
    }
    if (installmentId) {
      throw new AppError(400, "Misc transactions cannot be linked to installments");
    }
    const transaction = await prisma.transaction.update({
      where: { id: paramId(req.params.id), userId: req.user!.id },
      data: {
        description,
        amount: Number.parseFloat(String(amount)),
        date: new Date(date),
        type,
        categoryId: optionalId(categoryId),
        cardId: optionalId(cardId),
        installmentId: null,
      },
    });
    res.json(resourceResponse(serialize(transaction), transactionLinks(transaction.id)));
  })
);

transactionsRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await prisma.transaction.delete({ where: { id: paramId(req.params.id), userId: req.user!.id } });
    res.json(resourceResponse({ success: true }, transactionLinks()));
  })
);
