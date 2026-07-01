import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AppRouter } from "@/routes/AppRouter";
import { applyTheme, getPreferredTheme, ThemeProvider } from "@/hooks/useTheme";
import { scheduleSplashDismiss } from "@/lib/splash-screen";
import "@/index.css";

const LEGACY_THEME_KEY = "fynix-theme";
const THEME_KEY = "finansee-theme";

const theme = getPreferredTheme();
applyTheme(theme);
window.localStorage.setItem(THEME_KEY, theme);
if (window.localStorage.getItem(LEGACY_THEME_KEY)) {
  window.localStorage.removeItem(LEGACY_THEME_KEY);
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider initialTheme={theme}>
      <AppRouter />
    </ThemeProvider>
  </StrictMode>
);

scheduleSplashDismiss();
