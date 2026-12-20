import { AuthGuard } from "@/components/organismos/AuthGuard";
import { AppHeader } from "@/components/organismos/AppHeader";
import { BottomDock } from "@/components/organismos/BottomDock";
import { QuickCreateFab } from "@/components/organismos/QuickCreateFab";
import { Sidebar } from "@/components/organismos/Sidebar";
import { AppToaster } from "@/components/organismos/AppToast";
import { ApiDiscoveryProvider, useApiDiscovery } from "@/context/ApiDiscoveryContext";
import { DashboardNavigationProvider } from "@/context/DashboardNavigationContext";
import { AppLoadingScreen } from "@/components/moleculas/PageSkeletons";
import { Navigate, Outlet } from "react-router-dom";

export function ProtectedShell() {
  const { user, loading } = useApiDiscovery();

  if (loading) {
    return <AppLoadingScreen />;
  }

  if (user?.role === "admin") {
    return <Navigate replace to="/admin" />;
  }

  return (
    <DashboardNavigationProvider>
      <div className="app-shell">
        <Sidebar />
        <div className="app-main">
          <AppHeader />
          <main className="app-content">
            <Outlet />
          </main>
        </div>
        <BottomDock />
        <QuickCreateFab />
      </div>
      <AppToaster />
    </DashboardNavigationProvider>
  );
}

export function ProtectedLayout() {
  return (
    <AuthGuard>
      <ApiDiscoveryProvider>
        <ProtectedShell />
      </ApiDiscoveryProvider>
    </AuthGuard>
  );
}
