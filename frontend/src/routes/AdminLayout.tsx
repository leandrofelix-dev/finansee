import { Navigate, Outlet } from "react-router-dom";
import { Users } from "lucide-react";

import { AuthGuard } from "@/components/organismos/AuthGuard";
import { AppToaster } from "@/components/organismos/AppToast";
import { FinanseeLogo } from "@/components/atoms/FinanseeLogo";
import { UserAvatar } from "@/components/atoms/UserAvatar";
import { LogoutButton } from "@/components/organismos/UserAvatarButton";
import { AppLoadingScreen } from "@/components/moleculas/PageSkeletons";
import { ApiDiscoveryProvider, useApiDiscovery } from "@/context/ApiDiscoveryContext";

function AdminShell() {
  const { user, loading } = useApiDiscovery();

  if (loading) {
    return <AppLoadingScreen />;
  }

  if (user?.role !== "admin") {
    return <Navigate replace to="/" />;
  }

  const displayName = user.name?.trim() || user.email || "Administrador";

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-40 flex items-center gap-3 border-b border-border bg-background/80 px-4 py-3 backdrop-blur-md md:px-6">
        <FinanseeLogo size="sm" />
        <span className="hidden items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground sm:inline-flex">
          <Users size={13} />
          Administração
        </span>
        <div className="ml-auto flex items-center gap-3">
          <span className="hidden text-sm font-medium text-foreground sm:inline">{displayName}</span>
          <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-[var(--finansee-surface-elevated)]">
            <UserAvatar
              className="size-full object-cover"
              fallbackClassName="size-full text-sm font-semibold text-foreground"
              image={user.image}
              name={displayName}
            />
          </span>
          <LogoutButton />
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:px-6">
        <Outlet />
      </main>

      <AppToaster />
    </div>
  );
}

export function AdminLayout() {
  return (
    <AuthGuard>
      <ApiDiscoveryProvider>
        <AdminShell />
      </ApiDiscoveryProvider>
    </AuthGuard>
  );
}
