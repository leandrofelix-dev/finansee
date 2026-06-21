import { Router } from "express";
import { prisma } from "../../../infrastructure/prisma/client.js";
import { categoryLinks } from "../../hateoas/resources.js";
import { collectionResponse, resourceResponse } from "../../hateoas/types.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { asyncHandler, optionalFloat, paramId, serialize } from "../../utils/helpers.js";
import { getQueryString, textContains } from "../../utils/collection-filters.js";
import { AppError } from "../../middleware/error-handler.js";

export const categoriesRouter = Router();

categoriesRouter.use(requireAuth);

categoriesRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const q = getQueryString(req, "q");
    const categories = await prisma.category.findMany({
      where: {
        userId: req.user!.id,
        ...(q ? { name: textContains(q) } : {}),
      },
      orderBy: { name: "asc" },
    });
    res.json(
      collectionResponse(
        serialize(categories),
        categoryLinks(),
        { count: categories.length }
      )
    );
  })
);

categoriesRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const { name, color, icon, allocationPercentage, maxLimit } = req.body;
    if (!name || !color || !icon) {
      throw new AppError(400, "Missing required fields");
    }
    const category = await prisma.category.create({
      data: {
        userId: req.user!.id,
        name,
        color,
        icon,
        allocationPercentage: optionalFloat(allocationPercentage),
        maxLimit: optionalFloat(maxLimit),
      },
    });
    res.status(201).json(resourceResponse(serialize(category), categoryLinks(category.id)));
  })
);

categoriesRouter.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const { name, color, icon, allocationPercentage, maxLimit } = req.body;
    if (!name || !color || !icon) {
      throw new AppError(400, "Missing required fields");
    }
    const category = await prisma.category.update({
      where: { id: paramId(req.params.id), userId: req.user!.id },
      data: {
        name,
        color,
        icon,
        allocationPercentage: optionalFloat(allocationPercentage),
        maxLimit: optionalFloat(maxLimit),
      },
    });
    res.json(resourceResponse(serialize(category), categoryLinks(category.id)));
  })
);

categoriesRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await prisma.category.delete({
      where: { id: paramId(req.params.id), userId: req.user!.id },
    });
    res.json(resourceResponse({ success: true }, categoryLinks()));
  })
);
