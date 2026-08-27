import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { apiFetchJson } from "@/lib/api-client";
import {
  ACCENT_STORAGE_KEY,
  DEFAULT_ACCENT_COLOR,
  applyAccentColor,
  getStoredAccentColor,
  normalizeAccentHex,
  persistAccentColor,
} from "@/lib/accent-color";
import { applyBrandIcons } from "@/lib/brand-icon";

type AccentColorContextValue = {
  accentColor: string;
  setAccentColor: (hex: string, options?: { persistRemote?: boolean }) => Promise<void>;
};

const AccentColorContext = createContext<AccentColorContextValue | null>(null);

type PreferencesAccentPayload = {
  accentColor?: string | null;
  data?: { accentColor?: string | null };
};

export function AccentColorProvider({ children }: { children: ReactNode }) {
  const [accentColor, setAccentColorState] = useState<string>(() => getStoredAccentColor());

  useEffect(() => {
    applyAccentColor(accentColor);
    applyBrandIcons(accentColor);
  }, [accentColor]);

  useEffect(() => {
    let cancelled = false;

    void apiFetchJson<PreferencesAccentPayload>("/api/v1/me/preferences")
      .then((payload) => {
        const remote = normalizeAccentHex(payload.accentColor ?? payload.data?.accentColor ?? null);
        if (!remote || cancelled) return;
        persistAccentColor(remote);
        setAccentColorState(remote);
        applyAccentColor(remote);
        applyBrandIcons(remote);
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, []);

  const setAccentColor = useCallback(async (hex: string, options?: { persistRemote?: boolean }) => {
    const next = normalizeAccentHex(hex) ?? DEFAULT_ACCENT_COLOR;
    persistAccentColor(next);
    applyAccentColor(next);
    applyBrandIcons(next);
    setAccentColorState(next);

    if (options?.persistRemote === false) return;

    try {
      await apiFetchJson("/api/v1/me/preferences", {
        method: "PUT",
        body: { accentColor: next },
      });
    } catch {
      // Local accent still applies when the user is logged out.
    }
  }, []);

  const value = useMemo(
    () => ({ accentColor, setAccentColor }),
    [accentColor, setAccentColor]
  );

  return createElement(AccentColorContext.Provider, { value }, children);
}

export function useAccentColor() {
  const context = useContext(AccentColorContext);
  if (!context) {
    throw new Error("useAccentColor must be used within AccentColorProvider");
  }
  return context;
}

export { ACCENT_STORAGE_KEY };
