import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { LoginPage } from "@/pages/LoginPage";
import { RegisterPage } from "@/pages/RegisterPage";
import { ProfilePage } from "@/pages/ProfilePage";
import {
  CalendarPage,
  CardsPage,
  CategoriesPage,
  ChartsPage,
  DashboardPage,
  DebtsPage,
  FixedPage,
  IncomesPage,
  InstallmentsPage,
  InstallmentsTimelinePage,
  InvoicesPage,
  PatrimonyPage,
  RetirementPage,
  TransactionsPage,
} from "@/pages/DashboardPages";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { AdminUsersPage } from "@/pages/AdminUsersPage";
import { GuestLayout } from "@/routes/GuestLayout";
import { ProtectedLayout } from "@/routes/ProtectedLayout";
import { AdminLayout } from "@/routes/AdminLayout";
import { DemoLayout } from "@/routes/DemoLayout";
import { isDemoLocation } from "@/lib/demo-session";

export function AppRouter() {
  const demo = isDemoLocation();

  return (
    <BrowserRouter basename={demo ? "/demo" : undefined}>
      <Routes>
        <Route element={<GuestLayout />}>
          <Route path="/auth/login" element={<LoginPage />} />
          <Route path="/auth/register" element={<RegisterPage />} />
        </Route>

        <Route element={<AdminLayout />}>
          <Route path="/admin" element={<AdminUsersPage />} />
        </Route>

        <Route element={demo ? <DemoLayout /> : <ProtectedLayout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/charts" element={<ChartsPage />} />
          <Route path="/cards" element={<CardsPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/incomes" element={<IncomesPage />} />
          <Route path="/fixed" element={<FixedPage />} />
          <Route path="/transactions" element={<TransactionsPage />} />
          <Route path="/installments/timeline" element={<InstallmentsTimelinePage />} />
          <Route path="/installments" element={<InstallmentsPage />} />
          <Route path="/invoices" element={<InvoicesPage />} />
          <Route path="/debts" element={<DebtsPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/patrimony" element={<PatrimonyPage />} />
          <Route path="/retirement" element={<RetirementPage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Route>

        <Route path="/404" element={<NotFoundPage />} />
        <Route path="*" element={<Navigate to="/404" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
