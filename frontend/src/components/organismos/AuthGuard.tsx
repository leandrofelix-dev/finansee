import { useEffect, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { authClient } from "@/lib/auth-client";
import { AppLoadingScreen } from "@/components/moleculas/PageSkeletons";

export function AuthGuard({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const { data: session, isPending } = authClient.useSession();

  useEffect(() => {
    if (!isPending && !session) {
      const currentPath = window.location.pathname;
      navigate(`/auth/login?redirect=${encodeURIComponent(currentPath)}`, { replace: true });
    }
  }, [session, isPending, navigate]);

  if (isPending) {
    return <AppLoadingScreen />;
  }

  if (!session) {
    return null;
  }

  return <>{children}</>;
}
