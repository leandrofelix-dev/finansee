const SPLASH_MIN_MS = 900;

let splashDismissStarted = false;

export function dismissSplashScreen() {
  if (splashDismissStarted) return;
  splashDismissStarted = true;

  const splash = document.getElementById("app-splash");
  if (!splash) return;

  splash.classList.add("app-splash--hide");
  window.setTimeout(() => splash.remove(), 450);
}

export function scheduleSplashDismiss() {
  const startedAt = performance.now();

  requestAnimationFrame(() => {
    const elapsed = performance.now() - startedAt;
    window.setTimeout(dismissSplashScreen, Math.max(0, SPLASH_MIN_MS - elapsed));
  });
}
