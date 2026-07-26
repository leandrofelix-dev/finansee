import type { ComponentType } from "react";
import {
  AlertCircle,
  BadgeDollarSign,
  CreditCard,
  PiggyBank,
  Settings2,
  ShoppingBag,
  WalletCards,
} from "lucide-react";

import { hrefForTab, tabToHref } from "@/lib/navigation";
import type { CrudResource } from "@/types/domain";

export type QuickCreateOption = {
  id: string;
  label: string;
  description: string;
  icon: ComponentType<{ size?: number; className?: string }>;
  href: string;
};

/** Screens that already expose a direct "Cadastrar" FAB for their own resource. */
const CRUD_LISTING_PATHS = new Set([
  tabToHref.cards,
  tabToHref.categories,
  tabToHref.incomes,
  tabToHref.fixed,
  tabToHref.transactions,
  tabToHref.installments,
  tabToHref.invoices,
  tabToHref.debts,
  "/patrimony",
]);

export function isCrudListingPath(pathname: string) {
  return CRUD_LISTING_PATHS.has(pathname);
}

export function hrefForQuickCreate(resource: CrudResource) {
  return `${hrefForTab(resource)}?create=1`;
}

export const quickCreateOptions: QuickCreateOption[] = [
  {
    id: "transactions",
    label: "Gasto avulso",
    description: "Despesa ou entrada pontual",
    icon: ShoppingBag,
    href: hrefForQuickCreate("transactions"),
  },
  {
    id: "incomes",
    label: "Entrada",
    description: "Salário ou receita",
    icon: BadgeDollarSign,
    href: hrefForQuickCreate("incomes"),
  },
  {
    id: "fixed",
    label: "Fixo",
    description: "Conta recorrente",
    icon: WalletCards,
    href: hrefForQuickCreate("fixed"),
  },
  {
    id: "installments",
    label: "Parcelamento",
    description: "Compra no cartão",
    icon: ShoppingBag,
    href: hrefForQuickCreate("installments"),
  },
  {
    id: "debts",
    label: "Dívida",
    description: "Compromisso a pagar",
    icon: AlertCircle,
    href: hrefForQuickCreate("debts"),
  },
  {
    id: "cards",
    label: "Cartão",
    description: "Novo cartão de crédito",
    icon: CreditCard,
    href: hrefForQuickCreate("cards"),
  },
  {
    id: "categories",
    label: "Categoria",
    description: "Organizar gastos",
    icon: Settings2,
    href: hrefForQuickCreate("categories"),
  },
  {
    id: "patrimony",
    label: "Reserva / investimento",
    description: "Movimento ou posição",
    icon: PiggyBank,
    href: "/patrimony?create=1",
  },
];
