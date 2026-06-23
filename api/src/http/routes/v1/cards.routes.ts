import { Router } from "express";
import { syncParcelasForCard } from "../../../domain/installment/sync-parcelas.js";
import { recalculateInvoicesExpected } from "../../../domain/invoice/recalculate.js";
import { prisma } from "../../../infrastructure/prisma/client.js";
import { cardLinks } from "../../hateoas/resources.js";
import { collectionResponse, resourceResponse } from "../../hateoas/types.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { createCartaoSchema, updateCartaoSchema } from "../../schemas/cartao.schema.js";
import { asyncHandler, paramId, serialize } from "../../utils/helpers.js";
import { getQueryString, textContains } from "../../utils/collection-filters.js";
import { parseBody } from "../../utils/validate.js";

export const cardsRouter = Router();

cardsRouter.use(requireAuth);

cardsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const q = getQueryString(req, "q");
    const cards = await prisma.cartao.findMany({
      where: {
        usuarioId: req.user!.id,
        ...(q ? { nome: textContains(q) } : {}),
      },
      orderBy: { nome: "asc" },
      include: { faturas: true },
    });
    res.json(collectionResponse(serialize(cards), cardLinks(), { count: cards.length }));
  })
);

cardsRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const { nome, limite, diaFechamento, diaVencimento, cor } = parseBody(createCartaoSchema, req.body);
    const card = await prisma.cartao.create({
      data: {
        usuarioId: req.user!.id,
        nome,
        limite: Number.parseFloat(String(limite)),
        diaFechamento: Number.parseInt(String(diaFechamento), 10),
        diaVencimento: Number.parseInt(String(diaVencimento), 10),
        cor,
      },
    });
    res.status(201).json(resourceResponse(serialize(card), cardLinks(card.id)));
  })
);

cardsRouter.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = paramId(req.params.id);
    const existing = await prisma.cartao.findFirst({
      where: { id, usuarioId: req.user!.id },
    });
    const { nome, limite, diaFechamento, diaVencimento, cor } = parseBody(updateCartaoSchema, req.body);
    const card = await prisma.cartao.update({
      where: { id, usuarioId: req.user!.id },
      data: {
        nome,
        limite: Number.parseFloat(String(limite)),
        diaFechamento: Number.parseInt(String(diaFechamento), 10),
        diaVencimento: Number.parseInt(String(diaVencimento), 10),
        cor,
      },
    });

    if (existing && existing.diaFechamento !== card.diaFechamento) {
      await syncParcelasForCard(req.user!.id, card.id);
      await recalculateInvoicesExpected({ usuarioId: req.user!.id, cartaoId: card.id });
    }

    res.json(resourceResponse(serialize(card), cardLinks(card.id)));
  })
);

cardsRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await prisma.cartao.delete({ where: { id: paramId(req.params.id), usuarioId: req.user!.id } });
    res.json(resourceResponse({ success: true }, cardLinks()));
  })
);
