import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AppRouter } from "@/routes/AppRouter";
import {
  applyTheme,
  getThemePreference,
  resolveTheme,
  ThemeProvider,
} from "@/hooks/useTheme";
import { scheduleSplashDismiss } from "@/lib/splash-screen";
import { registerServiceWorker } from "@/lib/web-push";
import "@/index.css";

const LEGACY_THEME_KEY = "fynix-theme";
const THEME_KEY = "finansee-theme";

const preference = getThemePreference();
const theme = resolveTheme(preference);
applyTheme(theme);
window.localStorage.setItem(THEME_KEY, preference);
if (window.localStorage.getItem(LEGACY_THEME_KEY)) {
  window.localStorage.removeItem(LEGACY_THEME_KEY);
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider initialPreference={preference}>
      <AppRouter />
    </ThemeProvider>
  </StrictMode>
);

scheduleSplashDismiss();
void registerServiceWorker().catch(() => undefined);
