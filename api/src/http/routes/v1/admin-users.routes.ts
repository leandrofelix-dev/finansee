import { Router } from "express";
import {
  deleteUserCascade,
  getUserById,
  listUsers,
  resetPassword,
  setBan,
  type AdminUserListItem,
} from "../../../domain/admin/users.js";
import { adminUserResource, adminUsersLink, apiPath, defaultMeta } from "../../hateoas/resources.js";
import { collectionResponse, link, resourceResponse } from "../../hateoas/types.js";
import { AppError } from "../../middleware/error-handler.js";
import { requireAdmin } from "../../middleware/require-admin.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { banUserSchema, resetPasswordSchema } from "../../schemas/admin-user.schema.js";
import { getQueryString } from "../../utils/collection-filters.js";
import { asyncHandler, paramId, serialize } from "../../utils/helpers.js";
import { parseBody } from "../../utils/validate.js";

export const adminUsersRouter = Router();

adminUsersRouter.use(requireAuth, requireAdmin);

function presentUserItem(user: AdminUserListItem, currentUserId: string) {
  const { links, actions } = adminUserResource(user.id, {
    banned: user.banned,
    isSelf: user.id === currentUserId,
  });
  return {
    ...serialize(user),
    _links: links,
    ...(actions.length ? { _actions: actions } : {}),
  };
}

function parsePositiveInt(value: string | undefined, fallback: number) {
  const parsed = Number.parseInt(String(value ?? ""), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

adminUsersRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const q = getQueryString(req, "q");
    const page = parsePositiveInt(getQueryString(req, "page"), 1);
    const pageSize = Math.min(parsePositiveInt(getQueryString(req, "pageSize"), 20), 100);
    const { items, total } = await listUsers({ q, skip: (page - 1) * pageSize, take: pageSize });

    res.json(
      collectionResponse(
        items.map((user) => presentUserItem(user, req.user!.id)),
        { self: adminUsersLink() },
        {
          count: items.length,
          total,
          page,
          pageSize,
          totalPages: Math.max(1, Math.ceil(total / pageSize)),
          ...defaultMeta,
        }
      )
    );
  })
);

adminUsersRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = paramId(req.params.id);
    if (id === req.user!.id) {
      throw new AppError(400, "Você não pode excluir a própria conta");
    }
    const user = await getUserById(id);
    if (!user) {
      throw new AppError(404, "Usuário não encontrado");
    }
    await deleteUserCascade(id);
    res.json(resourceResponse({ success: true }, { collection: adminUsersLink() }));
  })
);

adminUsersRouter.put(
  "/:id/ban",
  asyncHandler(async (req, res) => {
    const id = paramId(req.params.id);
    if (id === req.user!.id) {
      throw new AppError(400, "Você não pode bloquear a própria conta");
    }
    const user = await getUserById(id);
    if (!user) {
      throw new AppError(404, "Usuário não encontrado");
    }
    const { banned, reason } = parseBody(banUserSchema, req.body);
    const updated = await setBan(id, { banned, reason });
    const { links, actions } = adminUserResource(updated.id, {
      banned: updated.banned,
      isSelf: false,
    });
    res.json(resourceResponse(serialize(updated), links, actions));
  })
);

adminUsersRouter.put(
  "/:id/reset-password",
  asyncHandler(async (req, res) => {
    const id = paramId(req.params.id);
    const user = await getUserById(id);
    if (!user) {
      throw new AppError(404, "Usuário não encontrado");
    }
    const { password } = parseBody(resetPasswordSchema, req.body);
    const result = await resetPassword(id, password);
    if (!result.updated) {
      throw new AppError(400, "Usuário não possui login por senha");
    }
    res.json(
      resourceResponse(
        { success: true },
        { self: link(apiPath(`/admin/users/${id}`)), collection: adminUsersLink() }
      )
    );
  })
);
