import { FinanceCalendar } from "@/components/templates/FinanceCalendar";
import { FinanceDashboard } from "@/components/templates/FinanceDashboard";
import { InstallmentTimeline } from "@/components/templates/InstallmentTimeline";
import { PatrimonyManager } from "@/components/templates/PatrimonyManager";
import { ProjectionPlanner } from "@/components/templates/ProjectionPlanner";
import type { DashboardTab } from "@/lib/navigation";

type Props = {
  initialTab?: DashboardTab;
};

export function DashboardPage({ initialTab = "overview" }: Props) {
  return <FinanceDashboard initialTab={initialTab} />;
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

export function ProjectionsPage() {
  return <ProjectionPlanner />;
}

export function PatrimonyPage() {
  return <PatrimonyManager />;
}
