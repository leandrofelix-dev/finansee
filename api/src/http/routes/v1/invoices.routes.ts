import { Router } from "express";
import { recalculateInvoicesExpected } from "../../../domain/invoice/recalculate.js";
import { prisma } from "../../../infrastructure/prisma/client.js";
import { invoiceLinks } from "../../hateoas/resources.js";
import { collectionResponse, link, resourceResponse } from "../../hateoas/types.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { AppError } from "../../middleware/error-handler.js";
import { asyncHandler, paramId, serialize, toBool } from "../../utils/helpers.js";
import { getQueryString, textContains } from "../../utils/collection-filters.js";

export const invoicesRouter = Router();

invoicesRouter.use(requireAuth);

invoicesRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const q = getQueryString(req, "q");
    const cardId = getQueryString(req, "cardId");
    const status = getQueryString(req, "status");

    const invoices = await prisma.cardInvoice.findMany({
      where: {
        userId: req.user!.id,
        ...(cardId ? { cardId } : {}),
        ...(status ? { status: status as "ABERTA" | "FECHADA" | "PAGA" } : {}),
        ...(q ? { card: { name: textContains(q) } } : {}),
      },
      orderBy: [{ year: "desc" }, { month: "desc" }],
      include: { card: true },
    });
    res.json(collectionResponse(serialize(invoices), invoiceLinks(), { count: invoices.length }));
  })
);

invoicesRouter.post(
  "/recalculate",
  asyncHandler(async (req, res) => {
    const { from, to, cardId } = req.query;
    const result = await recalculateInvoicesExpected({
      userId: req.user!.id,
      from: from ? new Date(String(from)) : undefined,
      to: to ? new Date(String(to)) : undefined,
      cardId: cardId ? String(cardId) : undefined,
    });

    res.json(
      resourceResponse(serialize(result), {
        self: link("/api/v1/invoices/recalculate", "POST"),
        collection: link("/api/v1/invoices"),
      })
    );
  })
);

invoicesRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const { cardId, month, year, realAmount, expectedAmount, status, isPaid, realAmountOverridden } =
      req.body;

    if (!cardId || month === undefined || year === undefined || realAmount === undefined) {
      throw new AppError(400, "Missing required fields");
    }

    const invoiceStatus = status ?? (toBool(isPaid) ? "PAGA" : "ABERTA");
    const overridden =
      realAmountOverridden !== undefined ? toBool(realAmountOverridden) : true;

    const card = await prisma.card.findFirst({
      where: { id: cardId, userId: req.user!.id },
    });
    if (!card) {
      throw new AppError(404, "Card Not Found");
    }

    const parsedRealAmount = Number.parseFloat(String(realAmount));
    const parsedExpected =
      expectedAmount !== undefined && expectedAmount !== ""
        ? Number.parseFloat(String(expectedAmount))
        : null;

    const invoice = await prisma.cardInvoice.upsert({
      where: {
        cardId_month_year: {
          cardId,
          month: Number.parseInt(String(month), 10),
          year: Number.parseInt(String(year), 10),
        },
      },
      update: {
        realAmount: parsedRealAmount,
        realAmountOverridden: overridden,
        status: invoiceStatus,
        ...(parsedExpected !== null ? { expectedAmount: parsedExpected } : {}),
      },
      create: {
        cardId,
        userId: req.user!.id,
        month: Number.parseInt(String(month), 10),
        year: Number.parseInt(String(year), 10),
        realAmount: parsedRealAmount,
        expectedAmount: parsedExpected,
        realAmountOverridden: overridden,
        status: invoiceStatus,
      },
      include: { card: true },
    });

    res.json(resourceResponse(serialize(invoice), invoiceLinks(invoice.id, invoice.status)));
  })
);

invoicesRouter.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const { cardId, month, year, realAmount, expectedAmount, status, realAmountOverridden } = req.body;

    if (!cardId || month === undefined || year === undefined || realAmount === undefined || !status) {
      throw new AppError(400, "Missing required fields");
    }

    const invoice = await prisma.cardInvoice.update({
      where: { id: paramId(req.params.id), userId: req.user!.id },
      data: {
        cardId,
        month: Number.parseInt(String(month), 10),
        year: Number.parseInt(String(year), 10),
        realAmount: Number.parseFloat(String(realAmount)),
        realAmountOverridden:
          realAmountOverridden !== undefined ? toBool(realAmountOverridden) : true,
        status,
        ...(expectedAmount !== undefined && expectedAmount !== ""
          ? { expectedAmount: Number.parseFloat(String(expectedAmount)) }
          : {}),
      },
      include: { card: true },
    });

    res.json(resourceResponse(serialize(invoice), invoiceLinks(invoice.id, invoice.status)));
  })
);

invoicesRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await prisma.cardInvoice.delete({ where: { id: paramId(req.params.id), userId: req.user!.id } });
    res.json(resourceResponse({ success: true }, invoiceLinks()));
  })
);
