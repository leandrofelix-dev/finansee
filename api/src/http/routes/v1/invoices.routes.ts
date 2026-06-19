import { Router } from "express";
import { prisma } from "../../../infrastructure/prisma/client.js";
import { invoiceLinks } from "../../hateoas/resources.js";
import { collectionResponse, resourceResponse } from "../../hateoas/types.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { AppError } from "../../middleware/error-handler.js";
import { asyncHandler, paramId, serialize, toBool } from "../../utils/helpers.js";

export const invoicesRouter = Router();

invoicesRouter.use(requireAuth);

invoicesRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const invoices = await prisma.cardInvoice.findMany({
      where: { userId: req.user!.id },
      orderBy: [{ year: "desc" }, { month: "desc" }],
      include: { card: true },
    });
    res.json(collectionResponse(serialize(invoices), invoiceLinks(), { count: invoices.length }));
  })
);

invoicesRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const { cardId, month, year, realAmount, status, isPaid } = req.body;

    if (!cardId || month === undefined || year === undefined || realAmount === undefined) {
      throw new AppError(400, "Missing required fields");
    }

    const invoiceStatus = status ?? (toBool(isPaid) ? "PAGA" : "ABERTA");

    const card = await prisma.card.findFirst({
      where: { id: cardId, userId: req.user!.id },
    });
    if (!card) {
      throw new AppError(404, "Card Not Found");
    }

    const invoice = await prisma.cardInvoice.upsert({
      where: {
        cardId_month_year: {
          cardId,
          month: Number.parseInt(String(month), 10),
          year: Number.parseInt(String(year), 10),
        },
      },
      update: {
        realAmount: Number.parseFloat(String(realAmount)),
        status: invoiceStatus,
      },
      create: {
        cardId,
        userId: req.user!.id,
        month: Number.parseInt(String(month), 10),
        year: Number.parseInt(String(year), 10),
        realAmount: Number.parseFloat(String(realAmount)),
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
    const { cardId, month, year, realAmount, status } = req.body;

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
        status,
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
