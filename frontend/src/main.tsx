import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AppRouter } from "@/routes/AppRouter";
import {
  applyTheme,
  getThemePreference,
  resolveTheme,
  ThemeProvider,
} from "@/hooks/useTheme";
import { AccentColorProvider } from "@/hooks/useAccentColor";
import { HideValuesProvider } from "@/hooks/useHideValues";
import { applyAccentColor, getStoredAccentColor } from "@/lib/accent-color";
import { applyBrandIcons } from "@/lib/brand-icon";
import { applyHideValues, getStoredHideValues } from "@/lib/hide-values";
import { scheduleSplashDismiss } from "@/lib/splash-screen";
import { registerServiceWorker } from "@/lib/pwa";
import "@/index.css";

const LEGACY_THEME_KEY = "fynix-theme";
const THEME_KEY = "finansee-theme";

const preference = getThemePreference();
const theme = resolveTheme(preference);
applyTheme(theme);
const initialAccent = getStoredAccentColor();
applyAccentColor(initialAccent);
applyBrandIcons(initialAccent);
applyHideValues(getStoredHideValues());
window.localStorage.setItem(THEME_KEY, preference);
if (window.localStorage.getItem(LEGACY_THEME_KEY)) {
  window.localStorage.removeItem(LEGACY_THEME_KEY);
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider initialPreference={preference}>
      <AccentColorProvider>
        <HideValuesProvider>
          <AppRouter />
        </HideValuesProvider>
      </AccentColorProvider>
    </ThemeProvider>
  </StrictMode>
);

scheduleSplashDismiss();
void registerServiceWorker().catch(() => undefined);
