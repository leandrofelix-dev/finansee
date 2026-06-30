import { Router } from "express";
import { prisma } from "../../../infrastructure/prisma/client.js";
import { patrimonyLinks } from "../../hateoas/resources.js";
import { collectionResponse, resourceResponse } from "../../hateoas/types.js";
import { requireAuth } from "../../middleware/require-auth.js";
import {
  createPosicaoPatrimonialSchema,
  updatePosicaoPatrimonialSchema,
} from "../../schemas/posicaoPatrimonial.schema.js";
import { asyncHandler, paramId, serialize } from "../../utils/helpers.js";
import { getQueryString, textContains } from "../../utils/collection-filters.js";
import { parseBody } from "../../utils/validate.js";

export const patrimonyRouter = Router();

patrimonyRouter.use(requireAuth);

patrimonyRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const q = getQueryString(req, "q");
    const tipo = getQueryString(req, "tipo");

    const positions = await prisma.posicaoPatrimonial.findMany({
      where: {
        usuarioId: req.user!.id,
        ...(tipo === "RESERVA_EMERGENCIA" || tipo === "OUTRO_INVESTIMENTO" ? { tipo } : {}),
        ...(q ? { descricao: textContains(q) } : {}),
      },
      orderBy: [{ tipo: "asc" }, { descricao: "asc" }],
    });

    res.json(
      collectionResponse(serialize(positions), patrimonyLinks(), { count: positions.length })
    );
  })
);

patrimonyRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const { descricao, valor, tipo } = parseBody(createPosicaoPatrimonialSchema, req.body);
    const position = await prisma.posicaoPatrimonial.create({
      data: {
        usuarioId: req.user!.id,
        descricao,
        valor,
        tipo,
      },
    });
    res.status(201).json(resourceResponse(serialize(position), patrimonyLinks(position.id)));
  })
);

patrimonyRouter.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const { descricao, valor, tipo } = parseBody(updatePosicaoPatrimonialSchema, req.body);
    const position = await prisma.posicaoPatrimonial.update({
      where: { id: paramId(req.params.id), usuarioId: req.user!.id },
      data: { descricao, valor, tipo },
    });
    res.json(resourceResponse(serialize(position), patrimonyLinks(position.id)));
  })
);

patrimonyRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await prisma.posicaoPatrimonial.delete({
      where: { id: paramId(req.params.id), usuarioId: req.user!.id },
    });
    res.json(resourceResponse({ success: true }, patrimonyLinks()));
  })
);
