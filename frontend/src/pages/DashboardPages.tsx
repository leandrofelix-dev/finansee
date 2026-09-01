import { useSyncExternalStore } from "react";
import { Navigate } from "react-router-dom";
import { FinanceCalendar } from "@/components/templates/FinanceCalendar";
import { FinanceDashboard } from "@/components/templates/FinanceDashboard";
import { InstallmentTimeline } from "@/components/templates/InstallmentTimeline";
import { PatrimonyManager } from "@/components/templates/PatrimonyManager";
import { CoastFirePlanner } from "@/components/templates/CoastFirePlanner";
import type { DashboardTab } from "@/lib/navigation";

type Props = {
  initialTab?: DashboardTab;
};

const DESKTOP_MEDIA = "(min-width: 768px)";

function subscribeDesktop(onStoreChange: () => void) {
  const media = window.matchMedia(DESKTOP_MEDIA);
  media.addEventListener("change", onStoreChange);
  return () => media.removeEventListener("change", onStoreChange);
}

function isDesktopViewport() {
  return window.matchMedia(DESKTOP_MEDIA).matches;
}

export function DashboardPage({ initialTab = "overview" }: Props) {
  return <FinanceDashboard initialTab={initialTab} />;
}

export function ChartsPage() {
  const isDesktop = useSyncExternalStore(subscribeDesktop, isDesktopViewport, () => false);

  if (isDesktop) {
    return <Navigate replace to="/" />;
  }

  return <FinanceDashboard surface="charts" />;
}

export function CardsPage() {
  return <FinanceDashboard initialTab="cards" />;
}

export function CategoriesPage() {
  return <FinanceDashboard initialTab="categories" />;
}

export function IncomesPage() {
  return <FinanceDashboard initialTab="incomes" />;
}

export function FixedPage() {
  return <FinanceDashboard initialTab="fixed" />;
}

export function TransactionsPage() {
  return <FinanceDashboard initialTab="transactions" />;
}

export function InstallmentsPage() {
  return <FinanceDashboard initialTab="installments" />;
}

export function InvoicesPage() {
  return <FinanceDashboard initialTab="invoices" />;
}

export function DebtsPage() {
  return <FinanceDashboard initialTab="debts" />;
}

export function InstallmentsTimelinePage() {
  return <InstallmentTimeline />;
}

export function CalendarPage() {
  return <FinanceCalendar />;
}

export function PatrimonyPage() {
  return <PatrimonyManager />;
}

export function RetirementPage() {
  return <CoastFirePlanner />;
}
