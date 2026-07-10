import { listUsersWithPushSubscriptions } from "../push/index.js";
import { syncNotifications } from "../notification/index.js";

/**
 * Syncs notifications (and sends Web Push for new ones) for every user with an active push subscription.
 * Used by the background interval so iOS PWAs receive alerts while closed.
 */
export async function syncPushSubscribers() {
  const userIds = await listUsersWithPushSubscriptions();
  let created = 0;
  let pushed = 0;

  for (const userId of userIds) {
    const result = await syncNotifications(userId);
    created += result.created;
    pushed += result.pushed ?? 0;
  }

  return { users: userIds.length, created, pushed };
}
