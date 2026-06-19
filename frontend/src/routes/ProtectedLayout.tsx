import { AuthGuard } from "@/components/organismos/AuthGuard";
import { AppHeader } from "@/components/organismos/AppHeader";
import { BottomDock } from "@/components/organismos/BottomDock";
import { Sidebar } from "@/components/organismos/Sidebar";
import { AppToaster } from "@/components/organismos/AppToast";
import { DashboardNavigationProvider } from "@/context/DashboardNavigationContext";
import { Outlet } from "react-router-dom";

export function ProtectedLayout() {
  return (
    <AuthGuard>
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
        </div>
        <AppToaster />
      </DashboardNavigationProvider>
    </AuthGuard>
  );
}
