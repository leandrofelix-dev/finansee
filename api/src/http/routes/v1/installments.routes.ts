import { Router } from "express";
import { prisma } from "../../../infrastructure/prisma/client.js";
import { installmentLinks } from "../../hateoas/resources.js";
import { collectionResponse, resourceResponse } from "../../hateoas/types.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { AppError } from "../../middleware/error-handler.js";
import { asyncHandler, paramId, serialize } from "../../utils/helpers.js";

export const installmentsRouter = Router();

installmentsRouter.use(requireAuth);

installmentsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const installments = await prisma.installment.findMany({
      where: { userId: req.user!.id },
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
    const { description, totalAmount, totalInstallments, currentInstallment, startDate, cardId, categoryId } =
      req.body;

    if (!description || totalAmount === undefined || !totalInstallments || !startDate || !cardId || !categoryId) {
      throw new AppError(400, "Missing required fields");
    }

    const tAmount = Number.parseFloat(String(totalAmount));
    const tInstallments = Number.parseInt(String(totalInstallments), 10);
    const curInstallment =
      currentInstallment !== undefined && currentInstallment !== ""
        ? Number.parseInt(String(currentInstallment), 10)
        : 1;
    const amtPerInstallment = tAmount / tInstallments;

    const installment = await prisma.installment.create({
      data: {
        userId: req.user!.id,
        description,
        totalAmount: tAmount,
        totalInstallments: tInstallments,
        currentInstallment: curInstallment,
        amountPerInstallment: amtPerInstallment,
        startDate: new Date(startDate),
        cardId,
        categoryId,
      },
    });

    await prisma.transaction.create({
      data: {
        userId: req.user!.id,
        description: `${description} (Parcela ${curInstallment}/${tInstallments})`,
        amount: amtPerInstallment,
        type: "OUTFLOW",
        date: new Date(startDate),
        categoryId,
        cardId,
        installmentId: installment.id,
      },
    });

    res.status(201).json(resourceResponse(serialize(installment), installmentLinks(installment.id)));
  })
);

installmentsRouter.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const { description, totalAmount, totalInstallments, currentInstallment, startDate, cardId, categoryId } =
      req.body;

    if (!description || totalAmount === undefined || !totalInstallments || !startDate || !cardId || !categoryId) {
      throw new AppError(400, "Missing required fields");
    }

    const tAmount = Number.parseFloat(String(totalAmount));
    const tInstallments = Number.parseInt(String(totalInstallments), 10);
    const curInstallment =
      currentInstallment !== undefined && currentInstallment !== ""
        ? Number.parseInt(String(currentInstallment), 10)
        : 1;

    const installment = await prisma.installment.update({
      where: { id: paramId(req.params.id), userId: req.user!.id },
      data: {
        description,
        totalAmount: tAmount,
        totalInstallments: tInstallments,
        currentInstallment: curInstallment,
        amountPerInstallment: tAmount / tInstallments,
        startDate: new Date(startDate),
        cardId,
        categoryId,
      },
    });

    res.json(resourceResponse(serialize(installment), installmentLinks(installment.id)));
  })
);

installmentsRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await prisma.installment.delete({ where: { id: paramId(req.params.id), userId: req.user!.id } });
    res.json(resourceResponse({ success: true }, installmentLinks()));
  })
);
