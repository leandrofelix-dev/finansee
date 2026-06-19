import { Router } from "express";
import { prisma } from "../../../infrastructure/prisma/client.js";
import { debtLinks } from "../../hateoas/resources.js";
import { collectionResponse, resourceResponse } from "../../hateoas/types.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { AppError } from "../../middleware/error-handler.js";
import { asyncHandler, paramId, optionalId, serialize, toBool } from "../../utils/helpers.js";

export const debtsRouter = Router();

debtsRouter.use(requireAuth);

debtsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const debts = await prisma.debt.findMany({
      where: { userId: req.user!.id },
      include: { category: true },
      orderBy: [{ isPaid: "asc" }, { date: "asc" }],
    });
    res.json(collectionResponse(serialize(debts), debtLinks(), { count: debts.length }));
  })
);

debtsRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const { description, amount, isRecurring, date, dueDay, categoryId, endDate, isPaid } = req.body;

    if (!description || amount === undefined || !date) {
      throw new AppError(400, "Missing required fields");
    }

    const recurring = toBool(isRecurring);

    const debt = await prisma.debt.create({
      data: {
        userId: req.user!.id,
        description,
        amount: Number.parseFloat(String(amount)),
        isRecurring: recurring,
        date: new Date(date),
        dueDay:
          recurring && dueDay !== undefined && dueDay !== ""
            ? Number.parseInt(String(dueDay), 10)
            : null,
        categoryId: optionalId(categoryId),
        endDate: endDate ? new Date(endDate) : null,
        isPaid: toBool(isPaid),
      },
      include: { category: true },
    });

    res.status(201).json(resourceResponse(serialize(debt), debtLinks(debt.id, debt.isPaid)));
  })
);

debtsRouter.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const { description, amount, isRecurring, date, dueDay, categoryId, endDate, isPaid } = req.body;

    if (!description || amount === undefined || !date) {
      throw new AppError(400, "Missing required fields");
    }

    const recurring = toBool(isRecurring);

    const debt = await prisma.debt.update({
      where: { id: paramId(req.params.id), userId: req.user!.id },
      data: {
        description,
        amount: Number.parseFloat(String(amount)),
        isRecurring: recurring,
        date: new Date(date),
        dueDay:
          recurring && dueDay !== undefined && dueDay !== ""
            ? Number.parseInt(String(dueDay), 10)
            : null,
        categoryId: optionalId(categoryId),
        endDate: endDate ? new Date(endDate) : null,
        isPaid: toBool(isPaid),
      },
      include: { category: true },
    });

    res.json(resourceResponse(serialize(debt), debtLinks(debt.id, debt.isPaid)));
  })
);

debtsRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await prisma.debt.delete({ where: { id: paramId(req.params.id), userId: req.user!.id } });
    res.json(resourceResponse({ success: true }, debtLinks()));
  })
);
