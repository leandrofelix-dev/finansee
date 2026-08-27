import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import {
  AdminUsersTable,
  type AdminUser,
} from "@/components/organismos/admin/AdminUsersTable";

const useApiDiscovery = vi.hoisted(() => vi.fn());

vi.mock("@/context/ApiDiscoveryContext", () => ({
  ApiDiscoveryProvider: ({ children }: { children: React.ReactNode }) => children,
  useApiDiscovery,
}));
vi.mock("@/components/organismos/AuthGuard", () => ({
  AuthGuard: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock("@/components/atoms/FinanseeLogo", () => ({ FinanseeLogo: () => null }));
vi.mock("@/components/atoms/UserAvatar", () => ({ UserAvatar: () => null }));
vi.mock("@/components/organismos/UserAvatarButton", () => ({ LogoutButton: () => null }));
vi.mock("@/components/organismos/AppToast", () => ({ AppToaster: () => null, notify: vi.fn() }));
vi.mock("@/components/organismos/Sidebar", () => ({ Sidebar: () => null }));
vi.mock("@/components/organismos/AppHeader", () => ({ AppHeader: () => null }));
vi.mock("@/components/organismos/BottomDock", () => ({ BottomDock: () => null }));
vi.mock("@/context/DashboardNavigationContext", () => ({
  DashboardNavigationProvider: ({ children }: { children: React.ReactNode }) => children,
}));

import { AdminLayout } from "@/routes/AdminLayout";
import { ProtectedLayout } from "@/routes/ProtectedLayout";
import { HideValuesProvider } from "@/hooks/useHideValues";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const regularUser: AdminUser = {
  id: "user-1",
  name: "Regular User",
  email: "regular@example.com",
  image: null,
  role: "user",
  banned: false,
  banReason: null,
  banExpires: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  _links: { delete: { href: "/api/v1/admin/users/user-1", method: "DELETE" } },
  _actions: [
    { name: "ban", href: "/api/v1/admin/users/user-1/ban", method: "PUT" },
    { name: "reset-password", href: "/api/v1/admin/users/user-1/reset-password", method: "PUT" },
  ],
};

const bannedUser: AdminUser = {
  ...regularUser,
  id: "user-2",
  name: "Banned User",
  email: "banned@example.com",
  banned: true,
  _actions: [
    { name: "unban", href: "/api/v1/admin/users/user-2/ban", method: "PUT" },
    { name: "reset-password", href: "/api/v1/admin/users/user-2/reset-password", method: "PUT" },
  ],
};

const selfAdmin: AdminUser = {
  id: "admin-1",
  name: "Admin Self",
  email: "admin@example.com",
  image: null,
  role: "admin",
  banned: false,
  banReason: null,
  banExpires: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  _actions: [
    { name: "reset-password", href: "/api/v1/admin/users/admin-1/reset-password", method: "PUT" },
  ],
};

describe("AdminUsersTable", () => {
  it("renders users with actions based on links and actions", () => {
    render(
      <AdminUsersTable
        currentUserId="admin-1"
        onBanToggle={() => undefined}
        onDelete={() => undefined}
        onResetPassword={() => undefined}
        users={[regularUser, bannedUser, selfAdmin]}
      />
    );

    expect(screen.getByText("Regular User")).toBeInTheDocument();
    expect(screen.getByText("Banned User")).toBeInTheDocument();
    expect(screen.getByText("Admin Self")).toBeInTheDocument();

    expect(screen.getByLabelText("Banir")).toBeInTheDocument();
    expect(screen.getByLabelText("Desbanir")).toBeInTheDocument();
    expect(screen.getAllByLabelText("Excluir")).toHaveLength(2);
    expect(screen.getAllByLabelText("Redefinir senha")).toHaveLength(3);
  });

  it("hides destructive actions for the admin's own row", () => {
    render(
      <AdminUsersTable
        currentUserId="admin-1"
        onBanToggle={() => undefined}
        onDelete={() => undefined}
        onResetPassword={() => undefined}
        users={[selfAdmin]}
      />
    );

    expect(screen.queryByLabelText("Excluir")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Banir")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Redefinir senha")).toBeInTheDocument();
  });
});

function renderRoutes(path: string) {
  return render(
    <HideValuesProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<div>ADMIN AREA</div>} />
          </Route>
          <Route element={<ProtectedLayout />}>
            <Route path="/" element={<div>FINANCE AREA</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </HideValuesProvider>
  );
}

describe("role-based routing", () => {
  beforeEach(() => {
    useApiDiscovery.mockReturnValue({ user: null, links: null, loading: false });
  });

  it("lets an admin access the admin area", () => {
    useApiDiscovery.mockReturnValue({
      user: { id: "admin-1", name: "Admin", email: "admin@example.com", role: "admin" },
      links: {},
      loading: false,
    });

    renderRoutes("/admin");

    expect(screen.getByText("ADMIN AREA")).toBeInTheDocument();
  });

  it("redirects a non-admin away from the admin area", () => {
    useApiDiscovery.mockReturnValue({
      user: { id: "user-1", name: "User", email: "user@example.com", role: "user" },
      links: {},
      loading: false,
    });

    renderRoutes("/admin");

    expect(screen.queryByText("ADMIN AREA")).not.toBeInTheDocument();
    expect(screen.getByText("FINANCE AREA")).toBeInTheDocument();
  });

  it("redirects an admin from the finance app to the admin area", () => {
    useApiDiscovery.mockReturnValue({
      user: { id: "admin-1", name: "Admin", email: "admin@example.com", role: "admin" },
      links: {},
      loading: false,
    });

    renderRoutes("/");

    expect(screen.getByText("ADMIN AREA")).toBeInTheDocument();
    expect(screen.queryByText("FINANCE AREA")).not.toBeInTheDocument();
  });
});
