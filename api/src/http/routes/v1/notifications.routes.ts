import { Router } from "express";
import {
  countUnreadNotifications,
  dismissNotification,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../../../domain/notification/index.js";
import { apiPath, defaultMeta, notificationLinks, notificationResource } from "../../hateoas/resources.js";
import { collectionResponse, link, resourceResponse } from "../../hateoas/types.js";
import { AppError } from "../../middleware/error-handler.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { asyncHandler, paramId, serialize } from "../../utils/helpers.js";
import { getQueryString } from "../../utils/collection-filters.js";

export const notificationsRouter = Router();

notificationsRouter.use(requireAuth);

function presentNotificationItem(
  notification: Awaited<ReturnType<typeof listNotifications>>[number]
) {
  const { links, actions } = notificationResource(notification.id, {
    lida: notification.lida,
    dispensada: notification.dispensada,
  });
  return {
    ...serialize(notification),
    _links: links,
    ...(actions.length ? { _actions: actions } : {}),
  };
}

notificationsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const unreadOnly = getQueryString(req, "unreadOnly") === "true";
    const notifications = await listNotifications(req.user!.id, { unreadOnly });
    const unreadCount = notifications.filter((item) => !item.lida).length;

    res.json(
      collectionResponse(
        notifications.map(presentNotificationItem),
        {
          ...notificationLinks(),
          unreadCount: link(apiPath("/notifications/unread-count")),
          readAll: link(apiPath("/notifications/read-all"), "POST"),
        },
        { count: notifications.length, unreadCount, ...defaultMeta }
      )
    );
  })
);

notificationsRouter.get(
  "/unread-count",
  asyncHandler(async (req, res) => {
    const count = await countUnreadNotifications(req.user!.id);
    res.json(
      resourceResponse(
        { count },
        {
          self: link(apiPath("/notifications/unread-count")),
          collection: link(apiPath("/notifications")),
        }
      )
    );
  })
);

notificationsRouter.post(
  "/read-all",
  asyncHandler(async (req, res) => {
    const updated = await markAllNotificationsRead(req.user!.id);
    res.json(
      resourceResponse(
        { success: true, updated },
        {
          self: link(apiPath("/notifications/read-all")),
          collection: link(apiPath("/notifications")),
        }
      )
    );
  })
);

notificationsRouter.put(
  "/:id/read",
  asyncHandler(async (req, res) => {
    const notification = await markNotificationRead(req.user!.id, paramId(req.params.id));
    if (!notification) {
      throw new AppError(404, "Notification not found");
    }
    const { links, actions } = notificationResource(notification.id, {
      lida: notification.lida,
      dispensada: notification.dispensada,
    });
    res.json(resourceResponse(serialize(notification), links, actions));
  })
);

notificationsRouter.put(
  "/:id/dismiss",
  asyncHandler(async (req, res) => {
    const notification = await dismissNotification(req.user!.id, paramId(req.params.id));
    if (!notification) {
      throw new AppError(404, "Notification not found");
    }
    const { links, actions } = notificationResource(notification.id, {
      lida: notification.lida,
      dispensada: notification.dispensada,
    });
    res.json(resourceResponse(serialize(notification), links, actions));
  })
);
