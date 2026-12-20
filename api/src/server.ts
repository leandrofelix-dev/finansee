import "./config/load-root-env.js";
import { createApp, getPort } from "./app.js";
import { getEnv } from "./config/env.js";
import { isPushConfigured } from "./domain/push/index.js";
import { syncPushSubscribers } from "./domain/push/sync-job.js";
import { purgeAllDemoUsers, purgeExpiredDemoSessions } from "./domain/demo/session.js";

const app = createApp();
const port = getPort();

app.listen(port, () => {
  console.log(`Finances API listening on http://localhost:${port}`);

  void purgeAllDemoUsers().catch((error) => {
    console.error("Demo cleanup failed", error);
  });
  setInterval(() => {
    void purgeExpiredDemoSessions().catch((error) => {
      console.error("Demo cleanup failed", error);
    });
  }, 15 * 60 * 1000);

  if (!isPushConfigured()) {
    console.log("Web Push disabled (VAPID keys not set)");
    return;
  }

  const intervalMs = getEnv().FINANSEE_PUSH_SYNC_INTERVAL_MS;
  const run = () => {
    syncPushSubscribers()
      .then((result) => {
        if (result.created > 0 || result.pushed > 0) {
          console.log(
            `Push sync: ${result.users} users, ${result.created} created, ${result.pushed} pushed`
          );
        }
      })
      .catch((error) => {
        console.error("Push sync failed", error);
      });
  };

  // Delay first run so the process is fully up; then hourly (configurable).
  setTimeout(run, 15_000);
  setInterval(run, intervalMs);
  console.log(`Web Push sync scheduled every ${Math.round(intervalMs / 60_000)} min`);
});
