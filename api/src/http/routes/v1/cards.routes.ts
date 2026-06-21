import { Router } from "express";
import { prisma } from "../../../infrastructure/prisma/client.js";
import { cardLinks } from "../../hateoas/resources.js";
import { collectionResponse, resourceResponse } from "../../hateoas/types.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { asyncHandler, paramId, serialize } from "../../utils/helpers.js";
import { getQueryString, textContains } from "../../utils/collection-filters.js";
import { AppError } from "../../middleware/error-handler.js";

export const cardsRouter = Router();

cardsRouter.use(requireAuth);

cardsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const q = getQueryString(req, "q");
    const cards = await prisma.card.findMany({
      where: {
        userId: req.user!.id,
        ...(q ? { name: textContains(q) } : {}),
      },
      orderBy: { name: "asc" },
      include: { invoices: true },
    });
    res.json(collectionResponse(serialize(cards), cardLinks(), { count: cards.length }));
  })
);

cardsRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const { name, limit, closingDay, dueDay, color } = req.body;
    if (!name || limit === undefined || !closingDay || !dueDay || !color) {
      throw new AppError(400, "Missing required fields");
    }
    const card = await prisma.card.create({
      data: {
        userId: req.user!.id,
        name,
        limit: Number.parseFloat(String(limit)),
        closingDay: Number.parseInt(String(closingDay), 10),
        dueDay: Number.parseInt(String(dueDay), 10),
        color,
      },
    });
    res.status(201).json(resourceResponse(serialize(card), cardLinks(card.id)));
  })
);

cardsRouter.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const { name, limit, closingDay, dueDay, color } = req.body;
    if (!name || limit === undefined || !closingDay || !dueDay || !color) {
      throw new AppError(400, "Missing required fields");
    }
    const card = await prisma.card.update({
      where: { id: paramId(req.params.id), userId: req.user!.id },
      data: {
        name,
        limit: Number.parseFloat(String(limit)),
        closingDay: Number.parseInt(String(closingDay), 10),
        dueDay: Number.parseInt(String(dueDay), 10),
        color,
      },
    });
    res.json(resourceResponse(serialize(card), cardLinks(card.id)));
  })
);

cardsRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await prisma.card.delete({ where: { id: paramId(req.params.id), userId: req.user!.id } });
    res.json(resourceResponse({ success: true }, cardLinks()));
  })
);
