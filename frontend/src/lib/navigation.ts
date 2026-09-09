import type { ComponentType } from "react";
import {
  ArrowDownCircle,
  BadgeDollarSign,
  CalendarDays,
  ChartGantt,
  ChartPie,
  CreditCard,
  Flame,
  LayoutDashboard,
  PiggyBank,
  Settings2,
  ShoppingBag,
  User,
  WalletCards,
} from "lucide-react";

export type DashboardTab =
  | "overview"
  | "cards"
  | "categories"
  | "incomes"
  | "fixed"
  | "transactions"
  | "installments"
  | "invoices"
  | "debts";

export type NavLinkItem = {
  href: string;
  label: string;
  icon: ComponentType<{ size?: number; className?: string }>;
  /** Evita marcar o link pai ativo em rotas filhas (ex.: /installments vs /installments/timeline). */
  exact?: boolean;
};

export const tabToHref: Record<DashboardTab, string> = {
  overview: "/",
  cards: "/cards",
  categories: "/categories",
  incomes: "/incomes",
  transactions: "/transactions",
  fixed: "/fixed",
  installments: "/installments",
  invoices: "/invoices",
  debts: "/debts",
};

export function hrefForTab(tab: DashboardTab) {
  return tabToHref[tab];
}

export function hrefForInvoice(params: {
  invoiceId: string;
  month: number;
  year: number;
  cardId?: string | null;
}) {
  const search = new URLSearchParams({
    invoiceId: params.invoiceId,
    month: String(params.month),
    year: String(params.year),
  });
  if (params.cardId) {
    search.set("cardId", params.cardId);
  }
  return `${tabToHref.invoices}?${search.toString()}`;
}

export function isLinkActive(pathname: string, href: string, exact = false) {
  if (href === "/" || exact) {
    return pathname === href;
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

export const mainLinks: NavLinkItem[] = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/calendar", label: "Calendário", icon: CalendarDays },
];

export const timelineLink: NavLinkItem = {
  href: "/installments/timeline",
  label: "Timeline",
  icon: ChartGantt,
};

export const chartsLink: NavLinkItem = {
  href: "/charts",
  label: "Dashboards",
  icon: ChartPie,
};

export const incomeLinks: NavLinkItem[] = [{ href: "/incomes", label: "Entradas", icon: BadgeDollarSign }];

export const outcomeLinks: NavLinkItem[] = [
  { href: "/fixed", label: "Gastos fixos", icon: WalletCards },
  { href: "/installments", label: "Parcelamentos", icon: ShoppingBag, exact: true },
  { href: "/transactions", label: "Gastos avulsos", icon: ShoppingBag },
];

export const creditCardLinks: NavLinkItem[] = [
  { href: "/cards", label: "Cartões", icon: WalletCards },
  { href: "/invoices", label: "Faturas", icon: CreditCard },
];

export const managementLinks: NavLinkItem[] = [
  { href: "/patrimony", label: "Reserva & investimentos", icon: PiggyBank },
  { href: "/retirement", label: "Coast FIRE", icon: Flame },
  { href: "/categories", label: "Categorias", icon: Settings2 },
  { href: "/profile", label: "Perfil", icon: User },
];

export const dockPrimaryLinks: NavLinkItem[] = [
  { href: "/", label: "Início", icon: LayoutDashboard },
  chartsLink,
  { href: "/calendar", label: "Calendário", icon: CalendarDays },
  timelineLink,
];

export const dockMoreLinks: NavLinkItem[] = [
  ...incomeLinks,
  ...outcomeLinks,
  ...creditCardLinks,
  { href: "/patrimony", label: "Reserva & investimentos", icon: PiggyBank },
  { href: "/retirement", label: "Coast FIRE", icon: Flame },
  { href: "/categories", label: "Categorias", icon: Settings2 },
];

export const navSections = {
  outcome: {
    id: "outcome",
    label: "Saídas",
    icon: ArrowDownCircle,
    links: outcomeLinks,
  },
  creditCards: {
    id: "creditCards",
    label: "Cartões de crédito",
    icon: CreditCard,
    links: creditCardLinks,
  },
} as const;
