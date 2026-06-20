import { Router } from "express";
import { buildInstallmentData } from "../../../domain/installment/index.js";
import { recalculateInvoicesForInstallmentChange } from "../../../domain/invoice/recalculate.js";
import { prisma } from "../../../infrastructure/prisma/client.js";
import { installmentLinks } from "../../hateoas/resources.js";
import { collectionResponse, resourceResponse } from "../../hateoas/types.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { AppError } from "../../middleware/error-handler.js";
import { asyncHandler, paramId, serialize } from "../../utils/helpers.js";
import { getQueryString, getQueryStringList, categoryIdFilter, textContains } from "../../utils/collection-filters.js";

export const installmentsRouter = Router();

installmentsRouter.use(requireAuth);

installmentsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const q = getQueryString(req, "q");
    const type = getQueryString(req, "type");
    const categoryIds = getQueryStringList(req, "categoryId");
    const cardId = getQueryString(req, "cardId");

    const installments = await prisma.installment.findMany({
      where: {
        userId: req.user!.id,
        ...(type ? { paymentMethod: type as "CASH" | "CARD" } : {}),
        ...categoryIdFilter(categoryIds),
        ...(cardId ? { cardId } : {}),
        ...(q
          ? {
              OR: [
                { description: textContains(q) },
                { category: { name: textContains(q) } },
                { card: { name: textContains(q) } },
                { paymentMethodDescription: textContains(q) },
              ],
            }
          : {}),
      },
      orderBy: { startDate: "desc" },
      include: { card: true, category: true },
    });
    res.json(
      collectionResponse(serialize(installments), installmentLinks(), { count: installments.length })
    );
  })
);

installmentsRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    let data;
    try {
      data = buildInstallmentData(req.body);
    } catch (error) {
      throw new AppError(400, error instanceof Error ? error.message : "Invalid installment data");
    }

    const installment = await prisma.installment.create({
      data: { ...data, userId: req.user!.id },
      include: { card: true, category: true },
    });

    await prisma.transaction.create({
      data: {
        userId: req.user!.id,
        description: `${data.description} (Parcela ${data.currentInstallment}/${data.totalInstallments})`,
        amount: data.amountPerInstallment,
        type: "OUTFLOW",
        date: data.startDate,
        categoryId: data.categoryId,
        cardId: data.cardId,
        installmentId: installment.id,
      },
    });

    await recalculateInvoicesForInstallmentChange(req.user!.id, data.cardId ?? null);

    res.status(201).json(resourceResponse(serialize(installment), installmentLinks(installment.id)));
  })
);

installmentsRouter.put(
  "/:id",
  asyncHandler(async (req, res) => {
    let data;
    try {
      data = buildInstallmentData(req.body);
    } catch (error) {
      throw new AppError(400, error instanceof Error ? error.message : "Invalid installment data");
    }

    const installment = await prisma.installment.update({
      where: { id: paramId(req.params.id), userId: req.user!.id },
      data,
      include: { card: true, category: true },
    });

    await recalculateInvoicesForInstallmentChange(req.user!.id, data.cardId ?? null);

    res.json(resourceResponse(serialize(installment), installmentLinks(installment.id)));
  })
);

installmentsRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const existing = await prisma.installment.findFirst({
      where: { id: paramId(req.params.id), userId: req.user!.id },
    });
    await prisma.installment.delete({ where: { id: paramId(req.params.id), userId: req.user!.id } });
    await recalculateInvoicesForInstallmentChange(req.user!.id, existing?.cardId ?? null);
    res.json(resourceResponse({ success: true }, installmentLinks()));
  })
);
