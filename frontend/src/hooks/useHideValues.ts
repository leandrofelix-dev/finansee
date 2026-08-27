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
import {
  applyHideValues,
  getStoredHideValues,
  persistHideValues,
} from "@/lib/hide-values";

type HideValuesContextValue = {
  hidden: boolean;
  toggleHidden: () => void;
  setHidden: (hidden: boolean) => void;
};

const HideValuesContext = createContext<HideValuesContextValue | null>(null);

export function HideValuesProvider({ children }: { children: ReactNode }) {
  const [hidden, setHiddenState] = useState(() => {
    const stored = getStoredHideValues();
    applyHideValues(stored);
    return stored;
  });

  useEffect(() => {
    applyHideValues(hidden);
  }, [hidden]);

  const setHidden = useCallback((next: boolean) => {
    applyHideValues(next);
    persistHideValues(next);
    setHiddenState(next);
  }, []);

  const toggleHidden = useCallback(() => {
    setHiddenState((current) => {
      const next = !current;
      applyHideValues(next);
      persistHideValues(next);
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ hidden, toggleHidden, setHidden }),
    [hidden, toggleHidden, setHidden]
  );

  return createElement(HideValuesContext.Provider, { value }, children);
}

export function useHideValues() {
  const context = useContext(HideValuesContext);
  if (!context) {
    throw new Error("useHideValues must be used within HideValuesProvider");
  }
  return context;
}
