import { useEffect, useState } from "react";
import { ApiDiscoveryProvider } from "@/context/ApiDiscoveryContext";
import { AppLoadingScreen } from "@/components/moleculas/PageSkeletons";
import { releaseDemoSessionOnLeave, startDemoSession } from "@/lib/demo-session";
import { ProtectedShell } from "@/routes/ProtectedLayout";

export function DemoLayout() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void startDemoSession()
      .then(() => {
        if (!cancelled) setReady(true);
      })
      .catch((caught: unknown) => {
        if (!cancelled) {
          setError(caught instanceof Error ? caught.message : "Não foi possível abrir a demonstração.");
        }
      });

    function onLeave() {
      releaseDemoSessionOnLeave();
    }
    window.addEventListener("pagehide", onLeave);
    return () => {
      cancelled = true;
      window.removeEventListener("pagehide", onLeave);
    };
  }, []);

  if (error) {
    return (
      <main className="grid min-h-dvh place-items-center px-6 text-center">
        <p className="text-sm text-muted-foreground">{error}</p>
      </main>
    );
  }

  if (!ready) {
    return <AppLoadingScreen />;
  }

  return (
    <ApiDiscoveryProvider>
      <p className="border-b border-border bg-card px-4 py-2 text-center text-sm text-muted-foreground">
        Demonstração. Os dados somem ao recarregar a página.
      </p>
      <ProtectedShell />
    </ApiDiscoveryProvider>
  );
}
