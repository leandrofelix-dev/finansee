import { Router } from "express";
import { recalculateInvoicesExpected } from "../../../domain/invoice/recalculate.js";
import { syncParcelasForCard } from "../../../domain/installment/sync-parcelas.js";
import { prisma } from "../../../infrastructure/prisma/client.js";
import { invoiceLinks } from "../../hateoas/resources.js";
import { collectionResponse, link, resourceResponse } from "../../hateoas/types.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { AppError } from "../../middleware/error-handler.js";
import { createFaturaSchema, updateFaturaSchema } from "../../schemas/fatura.schema.js";
import { asyncHandler, paramId, serialize, toBool } from "../../utils/helpers.js";
import { parseBody } from "../../utils/validate.js";
import { getQueryString, textContains } from "../../utils/collection-filters.js";

export const invoicesRouter = Router();

invoicesRouter.use(requireAuth);

invoicesRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const q = getQueryString(req, "q");
    const cardId = getQueryString(req, "cardId");
    const status = getQueryString(req, "status");

    const invoices = await prisma.faturaCartao.findMany({
      where: {
        usuarioId: req.user!.id,
        ...(cardId ? { cartaoId: cardId } : {}),
        ...(status ? { status: status as "ABERTA" | "FECHADA" | "PAGA" } : {}),
        ...(q ? { cartao: { nome: textContains(q) } } : {}),
      },
      orderBy: [{ ano: "desc" }, { mes: "desc" }, { cartao: { nome: "asc" } }, { cartaoId: "asc" }],
      include: { cartao: true },
    });
    res.json(collectionResponse(serialize(invoices), invoiceLinks(), { count: invoices.length }));
  })
);

invoicesRouter.post(
  "/recalculate",
  asyncHandler(async (req, res) => {
    const { from, to, cardId } = req.query;
    const result = await recalculateInvoicesExpected({
      usuarioId: req.user!.id,
      from: from ? new Date(String(from)) : undefined,
      to: to ? new Date(String(to)) : undefined,
      cartaoId: cardId ? String(cardId) : undefined,
    });

    res.json(
      resourceResponse(serialize(result), {
        self: link("/api/v1/invoices/recalculate", "POST"),
        collection: link("/api/v1/invoices"),
      })
    );
  })
);

const STATUS_FATURA: Record<string, "ABERTA" | "FECHADA" | "PAGA"> = {
  ABERTA: "ABERTA",
  FECHADA: "FECHADA",
  PAGA: "PAGA",
  OPEN: "ABERTA",
  CLOSED: "FECHADA",
  PAID: "PAGA",
};

function normalizeInvoiceStatus(status: string | undefined, pago?: boolean | string) {
  if (status) {
    const normalized = STATUS_FATURA[status.toUpperCase()];
    if (!normalized) {
      throw new AppError(400, "Invalid invoice status");
    }
    return normalized;
  }
  return toBool(pago) ? "PAGA" : "ABERTA";
}

invoicesRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const { cartaoId, mes, ano, valorReal, valorEsperado, status, pago, valorRealManual } = parseBody(
      createFaturaSchema,
      req.body
    );

    const invoiceStatus = normalizeInvoiceStatus(status, pago);
    const overridden = valorRealManual !== undefined ? toBool(valorRealManual) : true;

    const card = await prisma.cartao.findFirst({
      where: { id: cartaoId, usuarioId: req.user!.id },
    });
    if (!card) {
      throw new AppError(404, "Card Not Found");
    }

    const parsedRealAmount = Number.parseFloat(String(valorReal));
    const parsedExpected =
      valorEsperado !== undefined && valorEsperado !== ""
        ? Number.parseFloat(String(valorEsperado))
        : null;

    const invoice = await prisma.faturaCartao.upsert({
      where: {
        cartaoId_mes_ano: {
          cartaoId,
          mes: Number.parseInt(String(mes), 10),
          ano: Number.parseInt(String(ano), 10),
        },
      },
      update: {
        valorReal: parsedRealAmount,
        valorRealManual: overridden,
        status: invoiceStatus,
        ...(parsedExpected !== null ? { valorEsperado: parsedExpected } : {}),
      },
      create: {
        cartaoId,
        usuarioId: req.user!.id,
        mes: Number.parseInt(String(mes), 10),
        ano: Number.parseInt(String(ano), 10),
        valorReal: parsedRealAmount,
        valorEsperado: parsedExpected,
        valorRealManual: overridden,
        status: invoiceStatus,
      },
      include: { cartao: true },
    });

    await syncParcelasForCard(req.user!.id, invoice.cartaoId);

    res.json(resourceResponse(serialize(invoice), invoiceLinks(invoice.id, invoice.status)));
  })
);

invoicesRouter.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const { cartaoId, mes, ano, valorReal, valorEsperado, status, valorRealManual } = parseBody(
      updateFaturaSchema,
      req.body
    );

    const invoice = await prisma.faturaCartao.update({
      where: { id: paramId(req.params.id), usuarioId: req.user!.id },
      data: {
        cartaoId,
        mes: Number.parseInt(String(mes), 10),
        ano: Number.parseInt(String(ano), 10),
        valorReal: Number.parseFloat(String(valorReal)),
        valorRealManual: valorRealManual !== undefined ? toBool(valorRealManual) : true,
        status: normalizeInvoiceStatus(status),
        ...(valorEsperado !== undefined && valorEsperado !== ""
          ? { valorEsperado: Number.parseFloat(String(valorEsperado)) }
          : {}),
      },
      include: { cartao: true },
    });

    await syncParcelasForCard(req.user!.id, invoice.cartaoId);

    res.json(resourceResponse(serialize(invoice), invoiceLinks(invoice.id, invoice.status)));
  })
);

invoicesRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await prisma.faturaCartao.delete({ where: { id: paramId(req.params.id), usuarioId: req.user!.id } });
    res.json(resourceResponse({ success: true }, invoiceLinks()));
  })
);
