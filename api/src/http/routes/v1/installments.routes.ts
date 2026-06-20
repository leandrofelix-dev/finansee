import { Router } from "express";
import { buildInstallmentData, buildInstallmentParcels } from "../../../domain/installment/index.js";
import { recalculateInvoicesForInstallmentChange } from "../../../domain/invoice/recalculate.js";
import { prisma } from "../../../infrastructure/prisma/client.js";
import { installmentLinks, installmentResource } from "../../hateoas/resources.js";
import { collectionResponse, resourceResponse } from "../../hateoas/types.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { AppError } from "../../middleware/error-handler.js";
import { asyncHandler, paramId, serialize, toBool } from "../../utils/helpers.js";
import { getQueryString, getQueryStringList, categoryIdFilter, textContains } from "../../utils/collection-filters.js";

export const installmentsRouter = Router();

installmentsRouter.use(requireAuth);

type InstallmentWithRelations = Awaited<
  ReturnType<
    typeof prisma.installment.findMany<{
      include: { card: true; category: true; payments: true };
    }>
  >
>[number];

type InvoiceSummary = {
  id: string;
  cardId: string;
  month: number;
  year: number;
  status: string;
};

function presentInstallment(installment: InstallmentWithRelations, invoices: InvoiceSummary[]) {
  const { payments, ...rest } = installment;
  const parcels = buildInstallmentParcels(installment, payments, invoices);

  return {
    ...serialize(rest),
    parcels,
  };
}

async function loadInvoicesForInstallments(userId: string, installments: InstallmentWithRelations[]) {
  const cardIds = [...new Set(installments.map((item) => item.cardId).filter(Boolean))] as string[];
  if (!cardIds.length) {
    return [] as InvoiceSummary[];
  }

  return prisma.cardInvoice.findMany({
    where: { userId, cardId: { in: cardIds } },
    select: { id: true, cardId: true, month: true, year: true, status: true },
  });
}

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
      include: { card: true, category: true, payments: true },
    });

    const invoices = await loadInvoicesForInstallments(req.user!.id, installments);

    res.json(
      collectionResponse(
        installments.map((installment) => presentInstallment(installment, invoices)),
        installmentLinks(),
        { count: installments.length }
      )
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
      include: { card: true, category: true, payments: true },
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

    const invoices = await loadInvoicesForInstallments(req.user!.id, [installment]);
    const { links, actions } = installmentResource(installment.id, installment.paymentMethod);

    res
      .status(201)
      .json(resourceResponse(presentInstallment(installment, invoices), links, actions));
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
      include: { card: true, category: true, payments: true },
    });

    await recalculateInvoicesForInstallmentChange(req.user!.id, data.cardId ?? null);

    const invoices = await loadInvoicesForInstallments(req.user!.id, [installment]);
    const { links, actions } = installmentResource(installment.id, installment.paymentMethod);

    res.json(resourceResponse(presentInstallment(installment, invoices), links, actions));
  })
);

installmentsRouter.put(
  "/:id/payments",
  asyncHandler(async (req, res) => {
    const installmentNumber = Number.parseInt(String(req.body.installmentNumber ?? ""), 10);
    const isPaid = toBool(req.body.isPaid);

    if (
      !Number.isInteger(installmentNumber) ||
      installmentNumber < 1
    ) {
      throw new AppError(400, "Invalid installment number");
    }

    const installment = await prisma.installment.findFirst({
      where: { id: paramId(req.params.id), userId: req.user!.id },
      include: { card: true, category: true, payments: true },
    });
    if (!installment) {
      throw new AppError(404, "Not Found");
    }
    if (installment.paymentMethod !== "CASH") {
      throw new AppError(400, "Only cash installments support manual parcel payments");
    }
    if (installmentNumber > installment.totalInstallments) {
      throw new AppError(400, "Installment number exceeds total installments");
    }

    await prisma.installmentPayment.upsert({
      where: {
        installmentId_installmentNumber: {
          installmentId: installment.id,
          installmentNumber,
        },
      },
      create: {
        installmentId: installment.id,
        installmentNumber,
        isPaid,
        paidAt: isPaid ? new Date() : null,
      },
      update: {
        isPaid,
        paidAt: isPaid ? new Date() : null,
      },
    });

    const updated = await prisma.installment.findFirstOrThrow({
      where: { id: installment.id, userId: req.user!.id },
      include: { card: true, category: true, payments: true },
    });

    const invoices = await loadInvoicesForInstallments(req.user!.id, [updated]);
    const { links, actions } = installmentResource(updated.id, updated.paymentMethod);

    res.json(resourceResponse(presentInstallment(updated, invoices), links, actions));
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
