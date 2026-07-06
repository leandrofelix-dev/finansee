import { Router } from "express";
import {
  createPatrimonyMovement,
  deletePatrimonyMovement,
  getLegacyReserveMigrationStatus,
  getReserveEvolution,
  listPatrimonyMovements,
  migrateLegacyReservePositions,
  updatePatrimonyMovement,
} from "../../../domain/patrimony/patrimony-movements.js";
import { prisma } from "../../../infrastructure/prisma/client.js";
import { patrimonyLinks, patrimonyMovementLinks } from "../../hateoas/resources.js";
import { collectionResponse, resourceResponse } from "../../hateoas/types.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { AppError } from "../../middleware/error-handler.js";
import {
  createMovimentoPatrimonialSchema,
  migrateLegacyReserveSchema,
  updateMovimentoPatrimonialSchema,
} from "../../schemas/movimentoPatrimonial.schema.js";
import {
  createPosicaoPatrimonialSchema,
  updatePosicaoPatrimonialSchema,
} from "../../schemas/posicaoPatrimonial.schema.js";
import { asyncHandler, paramId, serialize } from "../../utils/helpers.js";
import { getQueryString, textContains } from "../../utils/collection-filters.js";
import { parseBody } from "../../utils/validate.js";

export const patrimonyRouter = Router();

patrimonyRouter.use(requireAuth);

function mapPatrimonyError(error: unknown): never {
  const message = error instanceof Error ? error.message : "Internal Server Error";
  if (message.includes("negativo") || message.includes("não encontrado")) {
    throw new AppError(400, message);
  }
  throw error;
}

patrimonyRouter.get(
  "/migration-status",
  asyncHandler(async (req, res) => {
    const status = await getLegacyReserveMigrationStatus(req.user!.id);
    res.json(
      resourceResponse(serialize(status), {
        self: { href: "/api/v1/patrimony/migration-status" },
        migrate: { href: "/api/v1/patrimony/migrate-legacy", method: "POST" },
        movements: { href: "/api/v1/patrimony/movements" },
      })
    );
  })
);

patrimonyRouter.post(
  "/migrate-legacy",
  asyncHandler(async (req, res) => {
    const { items } = parseBody(migrateLegacyReserveSchema, req.body);
    try {
      const migrated = await migrateLegacyReservePositions(req.user!.id, items);
      res.json(
        resourceResponse(serialize({ migratedCount: migrated.length }), {
          self: { href: "/api/v1/patrimony/migrate-legacy" },
          movements: { href: "/api/v1/patrimony/movements" },
        })
      );
    } catch (error) {
      mapPatrimonyError(error);
    }
  })
);

patrimonyRouter.get(
  "/reserve/evolution",
  asyncHandler(async (req, res) => {
    const months = Number.parseInt(String(req.query.months ?? "12"), 10);
    const evolution = await getReserveEvolution(
      req.user!.id,
      Number.isInteger(months) && months > 0 ? months : 12
    );
    res.json(
      resourceResponse(serialize(evolution), {
        self: { href: "/api/v1/patrimony/reserve/evolution" },
        movements: { href: "/api/v1/patrimony/movements" },
      })
    );
  })
);

patrimonyRouter.get(
  "/movements",
  asyncHandler(async (req, res) => {
    const escopo = getQueryString(req, "escopo");
    const resolvedEscopo =
      escopo === "RESERVA_EMERGENCIA" || escopo === "OUTRO_INVESTIMENTO"
        ? escopo
        : "RESERVA_EMERGENCIA";

    const movements = await listPatrimonyMovements(req.user!.id, resolvedEscopo);
    res.json(
      collectionResponse(serialize(movements), patrimonyMovementLinks(), {
        count: movements.length,
      })
    );
  })
);

patrimonyRouter.post(
  "/movements",
  asyncHandler(async (req, res) => {
    const body = parseBody(createMovimentoPatrimonialSchema, req.body);
    try {
      const movement = await createPatrimonyMovement(req.user!.id, body);
      res
        .status(201)
        .json(resourceResponse(serialize(movement), patrimonyMovementLinks(movement.id)));
    } catch (error) {
      mapPatrimonyError(error);
    }
  })
);

patrimonyRouter.put(
  "/movements/:id",
  asyncHandler(async (req, res) => {
    const body = parseBody(updateMovimentoPatrimonialSchema, req.body);
    try {
      const movement = await updatePatrimonyMovement(req.user!.id, paramId(req.params.id), body);
      res.json(resourceResponse(serialize(movement), patrimonyMovementLinks(movement.id)));
    } catch (error) {
      mapPatrimonyError(error);
    }
  })
);

patrimonyRouter.delete(
  "/movements/:id",
  asyncHandler(async (req, res) => {
    try {
      await deletePatrimonyMovement(req.user!.id, paramId(req.params.id));
      res.json(resourceResponse({ success: true }, patrimonyMovementLinks()));
    } catch (error) {
      mapPatrimonyError(error);
    }
  })
);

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
    if (tipo === "RESERVA_EMERGENCIA") {
      throw new AppError(
        400,
        "A reserva de emergência é atualizada por aportes e retiradas. Use /patrimony/movements."
      );
    }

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
    if (tipo === "RESERVA_EMERGENCIA") {
      throw new AppError(
        400,
        "A reserva de emergência é atualizada por aportes e retiradas. Use /patrimony/movements."
      );
    }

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
