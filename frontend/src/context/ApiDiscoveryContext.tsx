import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { ApiError, getMe } from "@/lib/api-client";
import type { ApiUser, Link } from "@/types/hateoas";

type ApiDiscoveryState = {
  user: ApiUser | null;
  links: Record<string, Link> | null;
  loading: boolean;
  error: ApiError | null;
  reload: () => Promise<void>;
};

const ApiDiscoveryContext = createContext<ApiDiscoveryState | null>(null);

export function ApiDiscoveryProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ApiUser | null>(null);
  const [links, setLinks] = useState<Record<string, Link> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await getMe();
      setUser(response.data);
      setLinks(response._links);
    } catch (caught) {
      setUser(null);
      setLinks(null);
      setError(caught instanceof ApiError ? caught : null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return (
    <ApiDiscoveryContext.Provider value={{ user, links, loading, error, reload }}>
      {children}
    </ApiDiscoveryContext.Provider>
  );
}

export function useApiDiscovery() {
  const context = useContext(ApiDiscoveryContext);
  if (!context) {
    throw new Error("useApiDiscovery must be used within ApiDiscoveryProvider");
  }
  return context;
}
