import { followLink } from "@/lib/api-client";
import {
  COLLECTION_REL,
  canMarkFixedPayment,
  canMarkInstallmentPayment,
  collectionAllowsCreate,
  fetchCollection,
  fetchResource,
  fixedExpensePaymentLink,
  installmentPaymentLink,
  itemAllowsDelete,
  itemAllowsUpdate,
  itemCrudLinks,
  linkWithQuery,
  type CrudResourceKey,
} from "@/lib/hateoas-helpers";
import { apiFetchJson } from "@/lib/api-helpers";
import { useApiDiscovery } from "@/context/ApiDiscoveryContext";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Link as RouterLink, useNavigate, useSearchParams } from "react-router-dom";
import {
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Tag,
} from "lucide-react";
import { Card as UiCard, CardContent, CardHeader, CardTitle } from "@/components/atoms/card";
import { Button } from "@/components/atoms/Button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/atoms/select";
import { Textarea } from "@/components/atoms/textarea";
import { BalanceHero } from "@/components/organismos/dashboard/BalanceHero";
import { CashflowChart, type CashflowPoint } from "@/components/organismos/dashboard/CashflowChart";
import { CategoryDonut } from "@/components/organismos/dashboard/CategoryDonut";
import { computeFinanceScore } from "@/components/organismos/dashboard/FinanceScore";
import { MetricCards } from "@/components/organismos/dashboard/MetricCards";
import { PeriodWorkflowCard } from "@/components/organismos/dashboard/PeriodWorkflowCard";
import { RecentTransactionsTable } from "@/components/organismos/dashboard/RecentTransactionsTable";
import { dismissToast, notify } from "@/components/organismos/AppToast";
import { TablePagination } from "@/components/moleculas/TablePagination";
import { CrudPanel, type CrudPanelPagination } from "@/components/moleculas/CrudPanel";
import { FormScreen } from "@/components/moleculas/FormScreen";
import { Modal } from "@/components/moleculas/Modal";
import { TableActions as Actions } from "@/components/moleculas/TableActions";
import {
  ActionsCell,
  CardTag,
  CategoryTag,
  ColumnHead,
  columnIcons,
  DateCell,
  debtStatusTone,
  DescriptionCell,
  DueDayCell,
  EmptyTableState,
  formatCurrency,
  invoiceStatusTone,
  MoneyCell,
  MonthYearCell,
  StatusCell,
  TextCell,
} from "@/components/moleculas/TableColumns";
import { formatDate, formatMonthYear } from "@/lib/format";
import { ColorPicker } from "@/components/moleculas/ColorPicker";
import { CategoryMultiSelect } from "@/components/moleculas/CategoryMultiSelect";
import { PaymentStatusSelect } from "@/components/moleculas/PaymentStatusSelect";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHeader,
  TableRow,
} from "@/components/atoms/table";
import {
  Field,
  FieldGroup,
  Form,
  FormActions,
  MoneyInput,
  PercentInput,
  StyledInput,
  StyledSelect,
} from "@/components/moleculas/FormControls";
import dashboardStyles from "@/components/organismos/dashboard/dashboard.module.css";
import { useDashboardNavigation } from "@/context/DashboardNavigationContext";
import { usePagination } from "@/hooks/usePagination";
import { incomeRecurrenceLabel } from "@/lib/api-helpers";
import {
  emptyResourceFilters,
  filterResetKey as collectionFilterResetKey,
  filtersAreActive,
  filtersToQuery,
  type ResourceFilters,
} from "@/lib/collection-filters";
import { incomeHasUpcomingReceipt, buildIncomeInstallments, incomeIsInstallmentPlan, compareIncomesByRecurrenceType, incomeInstallmentPlanTotal, incomeInstallmentRemainingTotal } from "@/lib/income-receipts";
import type { Link } from "@/types/hateoas";
import { hrefForInvoice, hrefForTab, type DashboardTab } from "@/lib/navigation";
import {
  getInstallmentParcels,
  getInstallmentProgress,
  installmentIsFinished,
  summarizeInstallments,
  type InstallmentParcel,
} from "@/lib/installment-progress";
import { paymentMethodLabel, type PaymentMethod } from "@/lib/payment-method";
import { categoryIconOptions, getCategoryIcon } from "@/lib/category-icons";
import { cn } from "@/lib/utils";
import styles from "./FinanceDashboard.module.css";

type Category = {
  id: string;
  name: string;
  color: string;
  icon: string;
  allocationPercentage?: number | null;
  maxLimit?: number | null;
};

type Card = {
  id: string;
  name: string;
  limit: number;
  closingDay: number;
  dueDay: number;
  color: string;
};

type Income = {
  id: string;
  description: string;
  notes?: string | null;
  amount: number;
  isRecurring: boolean;
  recurrenceLabel?: string;
  recurrenceType?: "NONE" | "WEEKLY" | "BIWEEKLY" | "MONTHLY" | "YEARLY";
  recurrenceDay?: number | null;
  recurrenceMonth?: number | null;
  recurrenceCount?: number | null;
  date: string;
  endDate?: string | null;
};

type FixedExpense = {
  id: string;
  description: string;
  amount: number;
  variationMargin: number;
  dueDay: number;
  recurrenceLabel?: string;
  recurrenceType?: "WEEKLY" | "BIWEEKLY" | "MONTHLY" | "YEARLY";
  recurrenceDay?: number | null;
  recurrenceMonth?: number | null;
  categoryId: string;
  category: Category;
  startDate: string;
  endDate?: string | null;
  isActive: boolean;
  isEmergencyReserve?: boolean;
  payments?: Array<{
    id: string;
    isPaid: boolean;
    month: number;
    year: number;
    paidAt?: string | null;
  }>;
};

type Installment = {
  id: string;
  description: string;
  totalAmount: number;
  totalInstallments: number;
  currentInstallment: number;
  amountPerInstallment: number;
  startDate: string;
  paymentMethod: PaymentMethod;
  paymentMethodDescription?: string | null;
  cardId?: string | null;
  card?: Card | null;
  categoryId: string;
  category: Category;
  parcels?: InstallmentParcel[];
};

type Transaction = {
  id: string;
  description: string;
  amount: number;
  type: "INFLOW" | "OUTFLOW";
  date: string;
  categoryId?: string | null;
  category?: Category | null;
  cardId?: string | null;
  card?: Card | null;
};

type Debt = {
  id: string;
  description: string;
  amount: number;
  isRecurring: boolean;
  date: string;
  dueDay?: number | null;
  categoryId?: string | null;
  category?: Category | null;
  endDate?: string | null;
  isPaid: boolean;
};

type Invoice = {
  id: string;
  cardId: string;
  month: number;
  year: number;
  realAmount: number;
  expectedAmount?: number | null;
  realAmountOverridden?: boolean;
  status: "ABERTA" | "FECHADA" | "PAGA";
  card: Card;
};

type CategoryAllocation = {
  id: string;
  name: string;
  color: string;
  target: number;
  spent: number;
  committed: number;
  remaining: number | null;
  dailyAllowance: number | null;
  usage: number;
};

type Advice = {
  daysRemaining: number;
  healthyDailySpend: number;
  period?: {
    start: string;
    end: string;
    label: string;
    startDay: number;
  };
  workflowSteps?: Array<{
    id: string;
    label: string;
    done: boolean;
    hint?: string;
    amount?: number;
  }>;
  totals: {
    spendableIncome: number;
    incomeToDate: number;
    fixedProjected: number;
    installmentProjected: number;
    debtProjected: number;
    outflowToDate: number;
    balanceNow: number;
    projectedMonthEnd: number;
    availableForMisc?: number;
    miscDailyAllowance?: number;
    miscSpentToDate?: number;
  };
  categoryAllocations: CategoryAllocation[];
  monthlyCashflow?: CashflowPoint[];
};

type Tab =
  | "overview"
  | "cards"
  | "categories"
  | "incomes"
  | "fixed"
  | "transactions"
  | "installments"
  | "invoices"
  | "debts";

type Editing = {
  resource: CrudResource;
  id: string;
  item: Record<string, unknown>;
} | null;

type CrudResource = Exclude<Tab, "overview">;

type DataState = {
  advice: Advice | null;
  cards: Card[];
  categories: Category[];
  incomes: Income[];
  fixedExpenses: FixedExpense[];
  installments: Installment[];
  transactions: Transaction[];
  debts: Debt[];
  invoices: Invoice[];
};

const RESOURCE_DATA_KEY = {
  cards: "cards",
  categories: "categories",
  incomes: "incomes",
  fixed: "fixedExpenses",
  transactions: "transactions",
  installments: "installments",
  invoices: "invoices",
  debts: "debts",
} as const satisfies Record<CrudResource, keyof DataState>;

const emptyData: DataState = {
  advice: null,
  cards: [],
  categories: [],
  incomes: [],
  fixedExpenses: [],
  installments: [],
  transactions: [],
  debts: [],
  invoices: [],
};

type CollectionLinksState = Record<CrudResourceKey, Record<string, Link>>;

const emptyCollectionLinks: CollectionLinksState = {
  cards: {},
  categories: {},
  incomes: {},
  fixed: {},
  transactions: {},
  installments: {},
  invoices: {},
  debts: {},
};

const hashToTab: Record<string, Tab> = {
  "#cartoes": "cards",
  "#categorias": "categories",
  "#receitas": "incomes",
  "#compras": "transactions",
  "#despesas": "fixed",
  "#parcelamentos": "installments",
  "#faturas": "invoices",
  "#dividas": "debts",
};

function visibleTabFor(tab: Tab): Tab {
  return tab;
}

function toCrudPagination<T>(pagination: ReturnType<typeof usePagination<T>>): CrudPanelPagination {
  return {
    onPageChange: pagination.setPage,
    onPageSizeChange: pagination.setPageSize,
    page: pagination.page,
    pageSize: pagination.pageSize,
    totalItems: pagination.totalItems,
    totalPages: pagination.totalPages,
  };
}

const categoryColorOptions = [
  "#10b981",
  "#14b8a6",
  "#3b82f6",
  "#6366f1",
  "#8b5cf6",
  "#ec4899",
  "#ef4444",
  "#f97316",
  "#f59e0b",
  "#84cc16",
  "#64748b",
  "#111827",
];

const monthFormatter = new Intl.DateTimeFormat("pt-BR", {
  month: "long",
  year: "numeric",
});

function formToObject(form: HTMLFormElement) {
  return Object.fromEntries(new FormData(form).entries());
}

function dateInput(value?: string | null) {
  return value ? new Date(value).toISOString().slice(0, 10) : "";
}

function monthInput(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function clampDayForMonth(year: number, month: number, day: number) {
  const lastDay = new Date(year, month, 0).getDate();
  return Math.min(day, lastDay);
}

function removeFormField(form: HTMLFormElement, name: string) {
  const field = form.elements.namedItem(name);
  if (field instanceof HTMLElement) {
    field.remove();
  }
}

function normalizeIncomeFormBeforeSubmit(
  form: HTMLFormElement,
  recurrenceType: string,
  durationType: string
) {
  if (durationType === "PERMANENT") {
    removeFormField(form, "recurrenceCount");
    removeFormField(form, "endDate");
    if (recurrenceType === "MONTHLY" || recurrenceType === "WEEKLY") {
      removeFormField(form, "date");
    }
    return;
  }

  if (durationType === "COUNT") {
    removeFormField(form, "endDate");
  }

  if (recurrenceType !== "MONTHLY") {
    return;
  }

  const dayValue = Number((form.elements.namedItem("recurrenceDay") as HTMLInputElement | null)?.value);
  if (!dayValue) {
    return;
  }

  let dateField = form.elements.namedItem("date") as HTMLInputElement | null;

  const startMonth = (form.elements.namedItem("startMonth") as HTMLInputElement | null)?.value;
  if (!startMonth) {
    return;
  }

  const [year, month] = startMonth.split("-").map(Number);
  if (!year || !month) {
    return;
  }

  const day = clampDayForMonth(year, month, dayValue);
  const normalizedDate = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

  if (!dateField) {
    dateField = document.createElement("input");
    dateField.type = "hidden";
    dateField.name = "date";
    form.appendChild(dateField);
  }

  dateField.value = normalizedDate;
}

function invoiceDueDate(invoice: Invoice) {
  const monthIndex = invoice.month - 1;
  const lastDayOfMonth = new Date(invoice.year, invoice.month, 0).getDate();
  const dueDay = Math.min(invoice.card.dueDay, lastDayOfMonth);

  return new Date(invoice.year, monthIndex, dueDay, 12, 0, 0, 0);
}

function asRecord(item: unknown): Record<string, unknown> {
  return item && typeof item === "object" ? (item as Record<string, unknown>) : {};
}

function text(item: Record<string, unknown>, key: string, fallback = "") {
  const value = item[key];
  return value === null || value === undefined ? fallback : String(value);
}

function numberText(item: Record<string, unknown>, key: string, fallback = "") {
  const value = item[key];
  return typeof value === "number" ? String(value) : text(item, key, fallback);
}

function booleanText(item: Record<string, unknown>, key: string, fallback = "false") {
  const value = item[key];
  if (typeof value === "boolean") return String(value);
  return text(item, key, fallback);
}

export function FinanceDashboard({ initialTab = "overview" }: { initialTab?: Tab }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigation = useDashboardNavigation();
  const { links: meLinks, reload: reloadDiscovery } = useApiDiscovery();
  const [activeTab, setActiveTab] = useState<Tab>(() => visibleTabFor(initialTab));
  const [data, setData] = useState<DataState>(emptyData);
  const [collectionLinks, setCollectionLinks] = useState<CollectionLinksState>(emptyCollectionLinks);
  const [editing, setEditing] = useState<Editing>(null);
  const [creating, setCreating] = useState<CrudResource | null>(null);
  const [draftFilters, setDraftFilters] = useState<Partial<Record<CrudResource, ResourceFilters>>>({});
  const [appliedFilters, setAppliedFilters] = useState<Partial<Record<CrudResource, ResourceFilters>>>({});
  const [filteringResource, setFilteringResource] = useState<CrudResource | null>(null);
  const [showPastIncomes, setShowPastIncomes] = useState(false);
  const [showFinishedInstallments, setShowFinishedInstallments] = useState(false);
  const [invoiceMonth, setInvoiceMonth] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });
  const [highlightedInvoiceId, setHighlightedInvoiceId] = useState<string | null>(null);
  const [, setLoading] = useState(true);

  const navigateToTab = useCallback((tab: DashboardTab) => {
    const visibleTab = visibleTabFor(tab);
    setActiveTab(visibleTab);
    setEditing(null);
    setCreating(null);
    navigate(hrefForTab(visibleTab));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [navigate]);

  useEffect(() => {
    navigation?.setNavigateHandler(navigateToTab);
    return () => navigation?.setNavigateHandler(null);
  }, [navigation, navigateToTab]);

  const loadResource = useCallback(
    async (resource: CrudResource, filter: ResourceFilters = emptyResourceFilters) => {
      if (!meLinks) return;

      setFilteringResource(resource);
      try {
        const collectionLink = meLinks[COLLECTION_REL[resource]];
        const query = filtersToQuery(resource, filter);
        const link =
          Object.keys(query).length > 0 ? linkWithQuery(collectionLink, query) : collectionLink;
        const result = await fetchCollection(link);
        const dataKey = RESOURCE_DATA_KEY[resource];

        setData((current) => ({ ...current, [dataKey]: result.data }));
        setCollectionLinks((current) => ({ ...current, [resource]: result.links }));
        setAppliedFilters((current) => ({ ...current, [resource]: filter }));
      } catch {
        notify({
          description: "Verifique os filtros e tente novamente.",
          title: "Não foi possível filtrar os registros",
          type: "error",
        });
      } finally {
        setFilteringResource(null);
      }
    },
    [meLinks]
  );

  const loadData = useCallback(async () => {
    if (!meLinks) return;

    setLoading(true);
    try {
      const dashboardLink = meLinks.dashboard;
      const adviceResponse = dashboardLink ? await fetchResource<Advice>(dashboardLink) : null;

      const [cards, categories, incomes, fixedExpenses, installments, transactions, debts, invoices] =
        await Promise.all([
          fetchCollection<Card>(meLinks[COLLECTION_REL.cards]),
          fetchCollection<Category>(meLinks[COLLECTION_REL.categories]),
          fetchCollection<Income>(meLinks[COLLECTION_REL.incomes]),
          fetchCollection<FixedExpense>(meLinks[COLLECTION_REL.fixed]),
          fetchCollection<Installment>(meLinks[COLLECTION_REL.installments]),
          fetchCollection<Transaction>(
            linkWithQuery(meLinks[COLLECTION_REL.transactions], { miscOnly: "true" })
          ),
          fetchCollection<Debt>(meLinks[COLLECTION_REL.debts]),
          fetchCollection<Invoice>(meLinks[COLLECTION_REL.invoices]),
        ]);

      setData({
        advice: adviceResponse?.data ?? null,
        cards: cards.data,
        categories: categories.data,
        incomes: incomes.data,
        fixedExpenses: fixedExpenses.data,
        installments: installments.data,
        transactions: transactions.data,
        debts: debts.data,
        invoices: invoices.data,
      });
      setCollectionLinks({
        cards: cards.links,
        categories: categories.links,
        incomes: incomes.links,
        fixed: fixedExpenses.links,
        installments: installments.links,
        transactions: transactions.links,
        debts: debts.links,
        invoices: invoices.links,
      });
    } catch {
      notify({
        description: "Se o schema mudou, rode `npx prisma db push` na API (não use db:setup — ele apaga os dados). Depois recarregue a página.",
        title: "Não foi possível carregar os dados",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [meLinks]);

  const reloadAfterMutation = useCallback(async () => {
    await loadData();
    const resource = activeTab === "overview" ? null : activeTab;
    if (resource && filtersAreActive(appliedFilters[resource] ?? emptyResourceFilters)) {
      await loadResource(resource, appliedFilters[resource] ?? emptyResourceFilters);
    }
  }, [activeTab, appliedFilters, loadData, loadResource]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    function syncTabFromHash() {
      const tab = hashToTab[window.location.hash];
      if (tab) {
        setActiveTab(visibleTabFor(tab));
        setEditing(null);
        setCreating(null);
      }
    }

    syncTabFromHash();
    window.addEventListener("hashchange", syncTabFromHash);
    return () => window.removeEventListener("hashchange", syncTabFromHash);
  }, []);

  async function submit(resource: Exclude<Tab, "overview">, event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const toastId = "finance-submit";
    notify({
      id: toastId,
      title: editing?.resource === resource ? "Atualizando registro..." : "Salvando registro...",
      type: "loading",
    });

    const form = event.currentTarget;
    const payload = formToObject(form);
    const isEditing = editing?.resource === resource;
    const links = collectionLinks[resource];
    const mutationLink = isEditing
      ? itemCrudLinks(links, editing.id).update
      : links.create;

    if (!mutationLink) {
      notify({
        description: "Esta operação não está disponível para o seu usuário.",
        id: toastId,
        title: "Não foi possível salvar",
        type: "error",
      });
      return;
    }

    try {
      await followLink(mutationLink, payload);
    } catch {
      notify({
        description: "Revise os campos obrigatórios e tente novamente.",
        id: toastId,
        title: "Não foi possível salvar",
        type: "error",
      });
      return;
    }

    form.reset();
    setEditing(null);
    setCreating(null);
    await reloadAfterMutation();
    await reloadDiscovery();
    notify({
      id: toastId,
      title: isEditing ? "Registro atualizado" : "Registro cadastrado",
      type: "success",
    });
  }

  async function remove(resource: Exclude<Tab, "overview">, id: string) {
    if (!window.confirm("Excluir este registro?")) return;

    const toastId = "finance-delete";
    notify({ id: toastId, title: "Excluindo registro...", type: "loading" });

    const deleteLink = itemCrudLinks(collectionLinks[resource], id).delete;
    if (!deleteLink) {
      notify({
        description: "Esta operação não está disponível para o seu usuário.",
        id: toastId,
        title: "Não foi possível excluir",
        type: "error",
      });
      return;
    }

    try {
      await followLink(deleteLink);
    } catch {
      notify({
        description: "Verifique se há vínculos com outros registros.",
        id: toastId,
        title: "Não foi possível excluir",
        type: "error",
      });
      return;
    }

    if (editing?.id === id) setEditing(null);
    await reloadAfterMutation();
    await reloadDiscovery();
    dismissToast(toastId);
    notify({ title: "Registro excluído", type: "success" });
  }

  async function setFixedExpensePayment(expense: FixedExpense, nextIsPaid: boolean) {
    const currentDate = new Date();
    const month = currentDate.getMonth() + 1;
    const year = currentDate.getFullYear();
    const currentPayment = expense.payments?.find(
      (payment) => payment.month === month && payment.year === year
    );

    if (Boolean(currentPayment?.isPaid) === nextIsPaid) {
      return;
    }

    const toastId = `fixed-payment-${expense.id}`;

    const paymentLink = fixedExpensePaymentLink(meLinks?.[COLLECTION_REL.fixed]?.href, expense.id);
    if (!paymentLink) {
      notify({
        id: toastId,
        title: "Não foi possível atualizar o pagamento",
        type: "error",
      });
      return;
    }

    notify({
      id: toastId,
      title: nextIsPaid ? "Marcando gasto como pago..." : "Marcando gasto como pendente...",
      type: "loading",
    });

    try {
      await followLink(paymentLink, { isPaid: nextIsPaid, month, year });
    } catch {
      notify({
        id: toastId,
        title: "Não foi possível atualizar o pagamento",
        type: "error",
      });
      return;
    }

    await reloadAfterMutation();
    notify({
      id: toastId,
      title: nextIsPaid ? "Gasto marcado como pago" : "Gasto marcado como pendente",
      type: "success",
    });
  }

  async function setInstallmentParcelPayment(
    installment: Installment,
    installmentNumber: number,
    nextIsPaid: boolean
  ) {
    const currentParcel = installment.parcels?.find((parcel) => parcel.number === installmentNumber);
    if (Boolean(currentParcel?.isPaid) === nextIsPaid) {
      return;
    }

    const toastId = `installment-payment-${installment.id}-${installmentNumber}`;
    const paymentLink = installmentPaymentLink(meLinks?.[COLLECTION_REL.installments]?.href, installment.id);
    if (!paymentLink) {
      notify({
        id: toastId,
        title: "Não foi possível atualizar a parcela",
        type: "error",
      });
      return;
    }

    notify({
      id: toastId,
      title: nextIsPaid ? "Marcando parcela como paga..." : "Marcando parcela como pendente...",
      type: "loading",
    });

    try {
      await followLink(paymentLink, { installmentNumber, isPaid: nextIsPaid });
    } catch {
      notify({
        id: toastId,
        title: "Não foi possível atualizar a parcela",
        type: "error",
      });
      return;
    }

    await reloadAfterMutation();
    notify({
      id: toastId,
      title: nextIsPaid ? "Parcela marcada como paga" : "Parcela marcada como pendente",
      type: "success",
    });
  }

  function edit(resource: Tab, item: Record<string, unknown>) {
    if (resource === "overview") return;

    setCreating(null);
    setEditing({ resource, id: String(item.id), item });
  }

  function create(resource: CrudResource) {
    setEditing(null);
    setCreating(resource);
  }

  function closeForm() {
    setEditing(null);
    setCreating(null);
  }

  function canCreateResource(resource: CrudResource) {
    return collectionAllowsCreate(collectionLinks[resource]);
  }

  const fixedPaymentAvailable = Boolean(meLinks?.[COLLECTION_REL.fixed]?.href);
  const installmentPaymentAvailable = Boolean(meLinks?.[COLLECTION_REL.installments]?.href);

  function resourceDraftFilters(resource: CrudResource) {
    return draftFilters[resource] ?? emptyResourceFilters;
  }

  function resourceAppliedFilters(resource: CrudResource) {
    return appliedFilters[resource] ?? emptyResourceFilters;
  }

  function updateDraftFilters(resource: CrudResource, patch: Partial<ResourceFilters>) {
    setDraftFilters((current) => ({
      ...current,
      [resource]: { ...resourceDraftFilters(resource), ...patch },
    }));
  }

  function applyFilters(resource: CrudResource) {
    void loadResource(resource, resourceDraftFilters(resource));
  }

  function clearFilters(resource: CrudResource) {
    setDraftFilters((current) => ({ ...current, [resource]: emptyResourceFilters }));
    void loadResource(resource, emptyResourceFilters);
  }

  const totals = data.advice?.totals;
  const financeScore = useMemo(
    () =>
      computeFinanceScore(
        data.advice?.categoryAllocations.map((category) => category.usage) ?? [],
        totals?.balanceNow ?? 0
      ),
    [data.advice?.categoryAllocations, totals?.balanceNow]
  );

  const activeFormResource = editing?.resource ?? creating;
  const shouldShowFormScreen = Boolean(activeFormResource);

  const cardsFilter = resourceDraftFilters("cards");
  const categoriesFilter = resourceDraftFilters("categories");
  const incomesFilter = resourceDraftFilters("incomes");
  const transactionsFilter = resourceDraftFilters("transactions");
  const fixedFilter = resourceDraftFilters("fixed");
  const installmentsFilter = resourceDraftFilters("installments");
  const invoicesFilter = resourceDraftFilters("invoices");
  const debtsFilter = resourceDraftFilters("debts");

  const visibleIncomes = useMemo(
    () =>
      data.incomes
        .filter((income) => showPastIncomes || incomeHasUpcomingReceipt(income))
        .sort(compareIncomesByRecurrenceType),
    [data.incomes, showPastIncomes]
  );

  const visibleInstallments = useMemo(
    () =>
      data.installments.filter(
        (installment) => showFinishedInstallments || !installmentIsFinished(installment)
      ),
    [data.installments, showFinishedInstallments]
  );

  const timelineInvoices = useMemo(
    () =>
      data.invoices
        .filter(
          (invoice) =>
            invoice.month === invoiceMonth.getMonth() + 1 &&
            invoice.year === invoiceMonth.getFullYear()
        )
        .sort((a, b) => invoiceDueDate(a).getTime() - invoiceDueDate(b).getTime()),
    [data.invoices, invoiceMonth]
  );

  const cardsPagination = usePagination(data.cards, {
    resetKey: collectionFilterResetKey(resourceAppliedFilters("cards")),
    screenKey: "cards",
  });
  const categoriesPagination = usePagination(data.categories, {
    resetKey: collectionFilterResetKey(resourceAppliedFilters("categories")),
    screenKey: "categories",
  });
  const incomesPagination = usePagination(visibleIncomes, {
    resetKey: `${collectionFilterResetKey(resourceAppliedFilters("incomes"))}&past=${showPastIncomes}`,
    screenKey: "incomes",
  });
  const transactionsPagination = usePagination(data.transactions, {
    resetKey: collectionFilterResetKey(resourceAppliedFilters("transactions")),
    screenKey: "transactions",
  });
  const fixedPagination = usePagination(data.fixedExpenses, {
    resetKey: collectionFilterResetKey(resourceAppliedFilters("fixed")),
    screenKey: "fixed",
  });
  const installmentsPagination = usePagination(visibleInstallments, {
    resetKey: `${collectionFilterResetKey(resourceAppliedFilters("installments"))}&finished=${showFinishedInstallments}`,
    screenKey: "installments",
  });
  const invoicesPagination = usePagination(timelineInvoices, {
    resetKey: `${collectionFilterResetKey(resourceAppliedFilters("invoices"))}&month=${invoiceMonth.getFullYear()}-${invoiceMonth.getMonth()}`,
    screenKey: "invoices",
  });
  const debtsPagination = usePagination(data.debts, {
    resetKey: collectionFilterResetKey(resourceAppliedFilters("debts")),
    screenKey: "debts",
  });

  useEffect(() => {
    const invoiceId = searchParams.get("invoiceId");
    if (!invoiceId || activeTab !== "invoices" || !data.invoices.length) {
      return;
    }

    const invoice = data.invoices.find((item) => item.id === invoiceId);
    const monthParam = searchParams.get("month");
    const yearParam = searchParams.get("year");

    if (invoice) {
      const targetMonth = new Date(invoice.year, invoice.month - 1, 1);
      setInvoiceMonth((current) => {
        if (
          current.getFullYear() === targetMonth.getFullYear() &&
          current.getMonth() === targetMonth.getMonth()
        ) {
          return current;
        }
        return targetMonth;
      });
      return;
    }

    if (monthParam && yearParam) {
      const month = Number.parseInt(monthParam, 10);
      const year = Number.parseInt(yearParam, 10);
      if (month >= 1 && month <= 12 && year >= 2000) {
        setInvoiceMonth(new Date(year, month - 1, 1));
      }
    }
  }, [searchParams, activeTab, data.invoices]);

  useEffect(() => {
    const invoiceId = searchParams.get("invoiceId");
    if (!invoiceId || activeTab !== "invoices") {
      return;
    }

    const index = timelineInvoices.findIndex((item) => item.id === invoiceId);
    if (index < 0) {
      return;
    }

    const targetPage = Math.floor(index / invoicesPagination.pageSize) + 1;
    if (invoicesPagination.page !== targetPage) {
      invoicesPagination.setPage(targetPage);
    }
    setHighlightedInvoiceId(invoiceId);
  }, [
    searchParams,
    activeTab,
    timelineInvoices,
    invoicesPagination.page,
    invoicesPagination.pageSize,
    invoicesPagination.setPage,
  ]);

  const fixedExpensesSummary = useMemo(
    () => ({
      count: data.fixedExpenses.length,
      total: data.fixedExpenses.reduce((sum, expense) => sum + fixedExpenseEffectiveAmount(expense), 0),
    }),
    [data.fixedExpenses]
  );

  const installmentsSummary = useMemo(
    () => summarizeInstallments(visibleInstallments, data.advice?.period ?? null),
    [data.advice?.period, visibleInstallments]
  );

  function renderForm(resource: CrudResource) {
    const formEditing = editing?.resource === resource ? editing.item : null;
    const onCancel = closeForm;

    if (resource === "cards") {
      return <CardForm editing={formEditing} onSubmit={(event) => submit("cards", event)} onCancel={onCancel} />;
    }

    if (resource === "categories") {
      return (
        <CategoryForm
          editing={formEditing}
          key={formEditing ? text(formEditing, "id", "edit-category") : "new-category"}
          onCancel={onCancel}
          onSubmit={(event) => submit("categories", event)}
        />
      );
    }

    if (resource === "incomes") {
      return (
        <IncomeForm
          editing={formEditing}
          key={formEditing ? text(formEditing, "id", "edit-income") : "new-income"}
          onCancel={onCancel}
          onSubmit={(event) => submit("incomes", event)}
        />
      );
    }

    if (resource === "transactions") {
      return <TransactionForm categories={data.categories} editing={formEditing} onSubmit={(event) => submit("transactions", event)} onCancel={onCancel} />;
    }

    if (resource === "fixed") {
      return (
        <FixedExpenseForm
          categories={data.categories}
          editing={formEditing}
          key={formEditing ? text(formEditing, "id", "edit-fixed") : "new-fixed"}
          onSubmit={(event) => submit("fixed", event)}
          onCancel={onCancel}
        />
      );
    }

    if (resource === "installments") {
      return <InstallmentForm cards={data.cards} categories={data.categories} editing={formEditing} onSubmit={(event) => submit("installments", event)} onCancel={onCancel} />;
    }

    if (resource === "invoices") {
      return <InvoiceForm cards={data.cards} editing={formEditing} onSubmit={(event) => submit("invoices", event)} onCancel={onCancel} />;
    }

    return <DebtForm categories={data.categories} editing={formEditing} onSubmit={(event) => submit("debts", event)} onCancel={onCancel} />;
  }

  function shiftInvoiceMonth(months: number) {
    setHighlightedInvoiceId(null);
    setSearchParams({});
    setInvoiceMonth((current) => new Date(current.getFullYear(), current.getMonth() + months, 1));
  }

  return (
    <div className={styles.page}>
      <>
      {activeTab === "overview" && totals ? (
        <section className={dashboardStyles.topRow}>
          <BalanceHero
            balance={totals.balanceNow}
            onDeposit={() => navigateToTab("incomes")}
            onSend={() => navigateToTab("transactions")}
            projectedMonthEnd={totals.projectedMonthEnd}
          />
          <MetricCards
            expense={totals.outflowToDate}
            financeScore={financeScore}
            income={totals.incomeToDate}
            projected={totals.projectedMonthEnd}
          />
        </section>
      ) : null}

      {activeTab === "overview" && data.advice?.workflowSteps?.length ? (
        <PeriodWorkflowCard
          availableForMisc={data.advice.totals.availableForMisc}
          miscDailyAllowance={data.advice.totals.miscDailyAllowance}
          periodLabel={data.advice.period?.label}
          steps={data.advice.workflowSteps}
        />
      ) : null}

      {activeTab === "overview" ? (
        <Overview
          advice={data.advice}
          collectionLinks={collectionLinks}
          invoices={data.invoices}
          installments={data.installments}
          installmentPaymentAvailable={installmentPaymentAvailable}
          onInstallmentParcelPayment={setInstallmentParcelPayment}
          onEdit={(resource, item) => edit(resource, asRecord(item))}
          transactions={data.transactions}
        />
      ) : null}

      {activeTab === "cards" ? (
        <CrudPanel
          canCreate={canCreateResource("cards")}
          filtering={filteringResource === "cards"}
          hasActiveFilters={filtersAreActive(resourceAppliedFilters("cards"))}
          onClear={() => clearFilters("cards")}
          onCreate={() => create("cards")}
          onFilter={() => applyFilters("cards")}
          onQueryChange={(query) => updateDraftFilters("cards", { q: query })}
          pagination={toCrudPagination(cardsPagination)}
          query={cardsFilter.q}
          title="Cartões"
        >
          <CardsTable
            cards={cardsPagination.pageItems}
            collectionLinks={collectionLinks.cards}
            onEdit={(item) => edit("cards", asRecord(item))}
            onDelete={(id) => remove("cards", id)}
          />
        </CrudPanel>
      ) : null}

      {activeTab === "categories" ? (
        <CrudPanel
          canCreate={canCreateResource("categories")}
          filtering={filteringResource === "categories"}
          hasActiveFilters={filtersAreActive(resourceAppliedFilters("categories"))}
          onClear={() => clearFilters("categories")}
          onCreate={() => create("categories")}
          onFilter={() => applyFilters("categories")}
          onQueryChange={(query) => updateDraftFilters("categories", { q: query })}
          pagination={toCrudPagination(categoriesPagination)}
          query={categoriesFilter.q}
          title="Categorias"
        >
          <CategoriesTable
            allocations={data.advice?.categoryAllocations ?? []}
            categories={categoriesPagination.pageItems}
            collectionLinks={collectionLinks.categories}
            onEdit={(item) => edit("categories", asRecord(item))}
            onDelete={(id) => remove("categories", id)}
          />
        </CrudPanel>
      ) : null}

      {activeTab === "incomes" ? (
        <CrudPanel
          canCreate={canCreateResource("incomes")}
          extraFilters={
            <>
              <Field label="Recorrência">
                <StyledSelect
                  onChange={(event) => updateDraftFilters("incomes", { type: event.target.value })}
                  value={incomesFilter.type}
                >
                  <option value="">Todas</option>
                  <option value="NONE">Isolada</option>
                  <option value="WEEKLY">Semanal</option>
                  <option value="BIWEEKLY">Quinzenal</option>
                  <option value="MONTHLY">Mensal</option>
                  <option value="YEARLY">Anual</option>
                </StyledSelect>
              </Field>
            </>
          }
          filtering={filteringResource === "incomes"}
          hasActiveFilters={filtersAreActive(resourceAppliedFilters("incomes"))}
          onClear={() => clearFilters("incomes")}
          onCreate={() => create("incomes")}
          onFilter={() => applyFilters("incomes")}
          onQueryChange={(query) => updateDraftFilters("incomes", { q: query })}
          pagination={toCrudPagination(incomesPagination)}
          query={incomesFilter.q}
          recordsToolbar={
            <button
              aria-checked={showPastIncomes}
              aria-label="Mostrar entradas passadas"
              className="inline-flex items-center gap-2"
              onClick={() => setShowPastIncomes((current) => !current)}
              role="switch"
              type="button"
            >
              <span
                aria-hidden
                className={cn(
                  "relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors",
                  showPastIncomes ? "bg-primary" : "bg-muted"
                )}
              >
                <span
                  className={cn(
                    "absolute top-0.5 left-0.5 size-4 rounded-full bg-background shadow transition-transform",
                    showPastIncomes && "translate-x-4"
                  )}
                />
              </span>
              <span className="text-sm text-muted-foreground">Mostrar entradas passadas</span>
            </button>
          }
          title="Entradas"
        >
          <IncomesTable
            collectionLinks={collectionLinks.incomes}
            emptyMessage={
              visibleIncomes.length === 0 && data.incomes.length > 0 && !showPastIncomes
                ? "Nenhuma entrada futura. Ative «Mostrar entradas passadas» para ver o histórico."
                : undefined
            }
            incomes={incomesPagination.pageItems}
            onEdit={(item) => edit("incomes", asRecord(item))}
            onDelete={(id) => remove("incomes", id)}
          />
        </CrudPanel>
      ) : null}

      {activeTab === "transactions" ? (
        <CrudPanel
          canCreate={canCreateResource("transactions")}
          extraFilters={
            <>
              <Field label="Tipo">
                <StyledSelect
                  onChange={(event) => updateDraftFilters("transactions", { type: event.target.value })}
                  value={transactionsFilter.type}
                >
                  <option value="">Todos</option>
                  <option value="OUTFLOW">Saída</option>
                  <option value="INFLOW">Entrada</option>
                </StyledSelect>
              </Field>
              <Field label="Categoria">
                <CategoryMultiSelect categories={data.categories} onChange={(categoryId) => updateDraftFilters("transactions", { categoryId })} value={transactionsFilter.categoryId} />
              </Field>
            </>
          }
          filtering={filteringResource === "transactions"}
          hasActiveFilters={filtersAreActive(resourceAppliedFilters("transactions"))}
          onClear={() => clearFilters("transactions")}
          onCreate={() => create("transactions")}
          onFilter={() => applyFilters("transactions")}
          onQueryChange={(query) => updateDraftFilters("transactions", { q: query })}
          pagination={toCrudPagination(transactionsPagination)}
          query={transactionsFilter.q}
          title="Gastos avulsos"
        >
          <TransactionsTable
            collectionLinks={collectionLinks.transactions}
            transactions={transactionsPagination.pageItems}
            onEdit={(item) => edit("transactions", asRecord(item))}
            onDelete={(id) => remove("transactions", id)}
          />
        </CrudPanel>
      ) : null}

      {activeTab === "debts" ? (
        <CrudPanel
          canCreate={canCreateResource("debts")}
          extraFilters={
            <>
              <Field label="Categoria">
                <CategoryMultiSelect categories={data.categories} onChange={(categoryId) => updateDraftFilters("debts", { categoryId })} value={debtsFilter.categoryId} />
              </Field>
              <Field label="Status">
                <StyledSelect
                  onChange={(event) => updateDraftFilters("debts", { status: event.target.value })}
                  value={debtsFilter.status}
                >
                  <option value="">Todos</option>
                  <option value="false">Pendente</option>
                  <option value="true">Paga</option>
                </StyledSelect>
              </Field>
              <Field label="Recorrência">
                <StyledSelect
                  onChange={(event) => updateDraftFilters("debts", { type: event.target.value })}
                  value={debtsFilter.type}
                >
                  <option value="">Todas</option>
                  <option value="false">Isolada</option>
                  <option value="true">Recorrente</option>
                </StyledSelect>
              </Field>
            </>
          }
          filtering={filteringResource === "debts"}
          hasActiveFilters={filtersAreActive(resourceAppliedFilters("debts"))}
          onClear={() => clearFilters("debts")}
          onCreate={() => create("debts")}
          onFilter={() => applyFilters("debts")}
          onQueryChange={(query) => updateDraftFilters("debts", { q: query })}
          pagination={toCrudPagination(debtsPagination)}
          query={debtsFilter.q}
          title="Dívidas"
        >
          <DebtsTable
            collectionLinks={collectionLinks.debts}
            debts={debtsPagination.pageItems}
            onEdit={(item) => edit("debts", asRecord(item))}
            onDelete={(id) => remove("debts", id)}
          />
        </CrudPanel>
      ) : null}

      {activeTab === "installments" ? (
        <div className={styles.unifiedStack}>
          <div className={styles.installmentsToolbar}>
            <p className={styles.installmentsToolbarHint}>
              Cartão e dinheiro (PIX, débito, boleto…) na mesma visão.
            </p>
            <RouterLink className={styles.installmentsTimelineLink} to="/installments/timeline">
              Ver timeline anual
            </RouterLink>
          </div>
          <CrudPanel
          canCreate={canCreateResource("installments")}
          extraFilters={
            <>
              <Field label="Método">
                <StyledSelect
                  onChange={(event) => updateDraftFilters("installments", { type: event.target.value })}
                  value={installmentsFilter.type}
                >
                  <option value="">Todos</option>
                  <option value="CASH">Dinheiro</option>
                  <option value="CARD">Cartão</option>
                </StyledSelect>
              </Field>
              <Field label="Cartão">
                <CardSelect cards={data.cards} onChange={(cardId) => updateDraftFilters("installments", { cardId })} value={installmentsFilter.cardId} />
              </Field>
              <Field label="Categoria">
                <CategoryMultiSelect categories={data.categories} onChange={(categoryId) => updateDraftFilters("installments", { categoryId })} value={installmentsFilter.categoryId} />
              </Field>
            </>
          }
          filtering={filteringResource === "installments"}
          hasActiveFilters={filtersAreActive(resourceAppliedFilters("installments"))}
          onClear={() => clearFilters("installments")}
          onCreate={() => create("installments")}
          onFilter={() => applyFilters("installments")}
          onQueryChange={(query) => updateDraftFilters("installments", { q: query })}
          pagination={toCrudPagination(installmentsPagination)}
          query={installmentsFilter.q}
          recordsToolbar={
            <button
              aria-checked={showFinishedInstallments}
              aria-label="Mostrar finalizadas"
              className="inline-flex items-center gap-2"
              onClick={() => setShowFinishedInstallments((current) => !current)}
              role="switch"
              type="button"
            >
              <span
                aria-hidden
                className={cn(
                  "relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors",
                  showFinishedInstallments ? "bg-primary" : "bg-muted"
                )}
              >
                <span
                  className={cn(
                    "absolute top-0.5 left-0.5 size-4 rounded-full bg-background shadow transition-transform",
                    showFinishedInstallments && "translate-x-4"
                  )}
                />
              </span>
              <span className="text-sm text-muted-foreground">Mostrar finalizadas</span>
            </button>
          }
          title="Parcelamentos"
        >
          <InstallmentsTable
            collectionLinks={collectionLinks.installments}
            emptyMessage={
              visibleInstallments.length === 0 && data.installments.length > 0 && !showFinishedInstallments
                ? "Nenhum parcelamento ativo. Ative «Mostrar finalizadas» para ver os concluídos."
                : undefined
            }
            installments={installmentsPagination.pageItems}
            installmentPaymentAvailable={installmentPaymentAvailable}
            onParcelPaymentChange={setInstallmentParcelPayment}
            onEdit={(item) => edit("installments", asRecord(item))}
            onDelete={(id) => remove("installments", id)}
            summary={installmentsSummary}
          />
        </CrudPanel>
        </div>
      ) : null}

      {activeTab === "fixed" ? (
        <CrudPanel
          canCreate={canCreateResource("fixed")}
          extraFilters={
            <>
              <Field label="Categoria">
                <CategoryMultiSelect categories={data.categories} onChange={(categoryId) => updateDraftFilters("fixed", { categoryId })} value={fixedFilter.categoryId} />
              </Field>
            </>
          }
          filtering={filteringResource === "fixed"}
          hasActiveFilters={filtersAreActive(resourceAppliedFilters("fixed"))}
          onClear={() => clearFilters("fixed")}
          onCreate={() => create("fixed")}
          onFilter={() => applyFilters("fixed")}
          onQueryChange={(query) => updateDraftFilters("fixed", { q: query })}
          pagination={toCrudPagination(fixedPagination)}
          query={fixedFilter.q}
          title="Fixos"
        >
          <FixedExpensesTable
            collectionLinks={collectionLinks.fixed}
            expenses={fixedPagination.pageItems}
            markPaymentAvailable={fixedPaymentAvailable}
            onEdit={(item) => edit("fixed", asRecord(item))}
            onDelete={(id) => remove("fixed", id)}
            onPaymentChange={setFixedExpensePayment}
            summary={fixedExpensesSummary}
          />
        </CrudPanel>
      ) : null}

      {activeTab === "invoices" ? (
        <CrudPanel
          canCreate={canCreateResource("invoices")}
          extraFilters={
            <>
              <Field label="Cartão">
                <CardSelect cards={data.cards} onChange={(cardId) => updateDraftFilters("invoices", { cardId })} value={invoicesFilter.cardId} />
              </Field>
              <Field label="Status">
                <StyledSelect
                  onChange={(event) => updateDraftFilters("invoices", { status: event.target.value })}
                  value={invoicesFilter.status}
                >
                  <option value="">Todos</option>
                  <option value="ABERTA">Aberta</option>
                  <option value="FECHADA">Fechada</option>
                  <option value="PAGA">Paga</option>
                </StyledSelect>
              </Field>
            </>
          }
          filtering={filteringResource === "invoices"}
          hasActiveFilters={filtersAreActive(resourceAppliedFilters("invoices"))}
          onClear={() => clearFilters("invoices")}
          onCreate={() => create("invoices")}
          onFilter={() => applyFilters("invoices")}
          onQueryChange={(query) => updateDraftFilters("invoices", { q: query })}
          pagination={toCrudPagination(invoicesPagination)}
          query={invoicesFilter.q}
          title="Faturas (cartões)"
        >
          <div className="mb-3 flex justify-end">
            <Button
              onClick={async () => {
                const toastId = "recalculate-invoices";
                notify({ id: toastId, title: "Recalculando faturas...", type: "loading" });
                try {
                  await apiFetchJson("/api/v1/invoices/recalculate", { method: "POST" });
                  notify({ id: toastId, title: "Valores esperados atualizados.", type: "success" });
                  await reloadAfterMutation();
                } catch (error) {
                  notify({
                    id: toastId,
                    title: error instanceof Error ? error.message : "Erro ao recalcular",
                    type: "error",
                  });
                }
              }}
              type="button"
              variant="secondary"
            >
              Recalcular esperado
            </Button>
          </div>
          <InvoiceTimeline
            allInvoices={timelineInvoices}
            collectionLinks={collectionLinks.invoices}
            highlightedInvoiceId={highlightedInvoiceId}
            invoices={invoicesPagination.pageItems}
            monthLabel={monthFormatter.format(invoiceMonth)}
            onDelete={(id) => remove("invoices", id)}
            onEdit={(item) => edit("invoices", asRecord(item))}
            onNextMonth={() => shiftInvoiceMonth(1)}
            onPreviousMonth={() => shiftInvoiceMonth(-1)}
            totalAmount={timelineInvoices.reduce(
              (sum, invoice) => sum + (invoice.realAmountOverridden ? invoice.realAmount : invoice.expectedAmount ?? invoice.realAmount),
              0
            )}
          />
        </CrudPanel>
      ) : null}
      </>

      {shouldShowFormScreen && activeFormResource ? (
        <Modal onClose={closeForm}>
          <FormScreen onBack={closeForm}>{renderForm(activeFormResource)}</FormScreen>
        </Modal>
      ) : null}
    </div>
  );
}

function Overview({
  advice,
  invoices,
  installments,
  installmentPaymentAvailable,
  transactions,
  collectionLinks,
  onEdit,
  onInstallmentParcelPayment,
}: {
  advice: Advice | null;
  invoices: Invoice[];
  installments: Installment[];
  installmentPaymentAvailable: boolean;
  transactions: Transaction[];
  collectionLinks: CollectionLinksState;
  onEdit: (resource: Tab, item: unknown) => void;
  onInstallmentParcelPayment: (installment: Installment, installmentNumber: number, isPaid: boolean) => void;
}) {
  const transactionsPagination = usePagination(transactions, {
    resetKey: "overview-transactions",
    screenKey: "overview-transactions",
  });
  const invoicesPagination = usePagination(invoices, {
    resetKey: "overview-invoices",
    screenKey: "overview-invoices",
  });
  const installmentsPagination = usePagination(installments, {
    resetKey: "overview-installments",
    screenKey: "overview-installments",
  });

  return (
    <div className={styles.overviewStack}>
      <section className={dashboardStyles.middleRow}>
        <article className={dashboardStyles.card} id="cashflow-section">
          <div className={dashboardStyles.cardHeader}>
            <h2 className={dashboardStyles.cardTitle}>Fluxo de caixa</h2>
            <span className={dashboardStyles.cardMeta}>Últimos 12 meses</span>
          </div>
          <div className={dashboardStyles.cardBody}>
            <CashflowChart data={advice?.monthlyCashflow ?? []} />
          </div>
        </article>
      </section>

      <section className={dashboardStyles.bottomRow}>
        <article className={dashboardStyles.card}>
          <div className={dashboardStyles.cardHeader}>
            <h2 className={dashboardStyles.cardTitle}>Transações recentes</h2>
            <span className={dashboardStyles.cardMeta}>Compras e entradas</span>
          </div>
          <div className={dashboardStyles.cardBody}>
            <RecentTransactionsTable
              onEdit={(item) => onEdit("transactions", item)}
              transactions={transactionsPagination.pageItems}
            />
            <TablePagination
              onPageChange={transactionsPagination.setPage}
              onPageSizeChange={transactionsPagination.setPageSize}
              page={transactionsPagination.page}
              pageSize={transactionsPagination.pageSize}
              totalItems={transactionsPagination.totalItems}
              totalPages={transactionsPagination.totalPages}
            />
          </div>
        </article>
        <article className={dashboardStyles.card}>
          <div className={dashboardStyles.cardHeader}>
            <h2 className={dashboardStyles.cardTitle}>Gastos por categoria</h2>
            <span className={dashboardStyles.cardMeta}>Mês atual</span>
          </div>
          <div className={dashboardStyles.cardBody}>
            <CategoryDonut categories={advice?.categoryAllocations ?? []} />
          </div>
        </article>
      </section>

      <section className={dashboardStyles.secondaryRow}>
        <section className={styles.panel}>
          <div className={styles.panelHeader}>
            <h2 className={styles.panelTitle}>Metas por categoria</h2>
            <span className={styles.panelMeta}>limite e gasto diário</span>
          </div>
          <div className={styles.panelBody}>
            {advice?.categoryAllocations.length ? (
              advice.categoryAllocations.map((category) => (
                <div className={styles.categoryRow} key={category.id}>
                  <div className={styles.categoryTop}>
                    <strong>{category.name}</strong>
                    <span>{category.remaining === null ? "sem meta" : formatCurrency(category.remaining)}</span>
                  </div>
                  <div className={styles.bar}>
                    <div className={styles.barFill} style={{ width: `${category.usage}%`, background: category.color }} />
                  </div>
                  <div className={styles.categoryHint}>
                    gasto: {formatCurrency(category.spent)} · meta:{" "}
                    {category.target > 0 ? formatCurrency(category.target) : "sem meta"} · por dia:{" "}
                    {category.dailyAllowance === null ? "sem meta" : formatCurrency(category.dailyAllowance)}
                  </div>
                </div>
              ))
            ) : (
              <div className={styles.empty}>Cadastre categorias para ver limites e aconselhamento.</div>
            )}
          </div>
        </section>

        <section className={styles.panel}>
          <div className={styles.panelHeader}>
            <h2 className={styles.panelTitle}>Faturas (cartões)</h2>
            <span className={styles.panelMeta}>fechamento e vencimento</span>
          </div>
          <div className={styles.panelBody}>
            <InvoicesTable
              collectionLinks={collectionLinks.invoices}
              compact
              invoices={invoicesPagination.pageItems}
              onEdit={(item) => onEdit("invoices", item)}
            />
            <TablePagination
              onPageChange={invoicesPagination.setPage}
              onPageSizeChange={invoicesPagination.setPageSize}
              page={invoicesPagination.page}
              pageSize={invoicesPagination.pageSize}
              totalItems={invoicesPagination.totalItems}
              totalPages={invoicesPagination.totalPages}
            />
          </div>
        </section>

        <section className={styles.panel}>
          <div className={styles.panelHeader}>
            <h2 className={styles.panelTitle}>Parcelamentos</h2>
            <RouterLink className={styles.installmentsTimelineLink} to="/installments/timeline">
              Ver timeline
            </RouterLink>
          </div>
          <div className={styles.panelBody}>
            <InstallmentsTable
              collectionLinks={collectionLinks.installments}
              compact
              installmentPaymentAvailable={installmentPaymentAvailable}
              installments={installmentsPagination.pageItems}
              onEdit={(item) => onEdit("installments", item)}
              onParcelPaymentChange={onInstallmentParcelPayment}
            />
            <TablePagination
              onPageChange={installmentsPagination.setPage}
              onPageSizeChange={installmentsPagination.setPageSize}
              page={installmentsPagination.page}
              pageSize={installmentsPagination.pageSize}
              totalItems={installmentsPagination.totalItems}
              totalPages={installmentsPagination.totalPages}
            />
          </div>
        </section>
      </section>
    </div>
  );
}

function RecurrenceTag({ income }: { income: Income }) {
  return (
    <span className={income.isRecurring ? styles.recurrenceTag : styles.singleTag}>
      <CalendarDays size={13} />
      {incomeRecurrenceLabel(income)}
    </span>
  );
}

function ExpenseRecurrenceTag({ expense }: { expense: FixedExpense }) {
  return (
    <span className={styles.recurrenceTag}>
      <CalendarDays size={13} />
      {incomeRecurrenceLabel({
        isRecurring: true,
        recurrenceLabel: expense.recurrenceLabel,
        recurrenceType: expense.recurrenceType ?? "MONTHLY",
        recurrenceDay: expense.recurrenceDay ?? expense.dueDay,
        recurrenceMonth: expense.recurrenceMonth,
        date: expense.startDate,
        endDate: expense.endDate,
      })}
    </span>
  );
}

function CardForm({
  editing,
  onSubmit,
  onCancel,
}: {
  editing: Record<string, unknown> | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}) {
  return (
    <Form key={text(editing ?? {}, "id", "new")} onSubmit={onSubmit}>
      <Field label="Nome"><StyledInput name="name" defaultValue={text(editing ?? {}, "name")} required /></Field>
      <FieldGroup>
        <Field label="Limite"><MoneyInput name="limit" step="0.01" defaultValue={numberText(editing ?? {}, "limit")} required /></Field>
        <ColorPicker defaultValue={text(editing ?? {}, "color", "#111827")} label="Cor" options={categoryColorOptions} />
      </FieldGroup>
      <FieldGroup>
        <Field label="Fecha dia"><StyledInput name="closingDay" type="number" min="1" max="31" defaultValue={numberText(editing ?? {}, "closingDay")} required /></Field>
        <Field label="Vence dia"><StyledInput name="dueDay" type="number" min="1" max="31" defaultValue={numberText(editing ?? {}, "dueDay")} required /></Field>
      </FieldGroup>
      <FormActions editing={Boolean(editing)} onCancel={onCancel} />
    </Form>
  );
}

function CategoryForm(props: {
  editing: Record<string, unknown> | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}) {
  const editing = props.editing ?? {};
  const editingId = text(editing, "id", "new");
  const initialName = text(editing, "name");
  const initialColor = text(editing, "color", "#10b981");
  const initialIcon = text(editing, "icon", "CircleDollarSign");
  const [categoryName, setCategoryName] = useState(initialName);
  const [selectedColor, setSelectedColor] = useState(initialColor);
  const [selectedIcon, setSelectedIcon] = useState(initialIcon);

  const SelectedIcon = categoryIconOptions.find((option) => option.name === selectedIcon)?.icon ?? Tag;

  return (
    <Form key={editingId} onSubmit={props.onSubmit}>
      <input name="icon" type="hidden" value={selectedIcon} />
      <Field label="Nome">
        <StyledInput name="name" onChange={(event) => setCategoryName(event.target.value)} required value={categoryName} />
      </Field>
      <ColorPicker defaultValue={initialColor} label="Cor" onChange={setSelectedColor} options={categoryColorOptions} value={selectedColor} />
      <div className={styles.field}>
        <span>Ícone</span>
        <div className={styles.iconPicker} role="radiogroup" aria-label="Ícones de categoria">
          {categoryIconOptions.map((option) => {
            const Icon = option.icon;
            const isSelected = selectedIcon === option.name;
            return (
              <Button
                aria-checked={isSelected}
                className={`${styles.iconOption} ${isSelected ? styles.iconOptionActive : ""}`}
                key={option.name}
                onClick={() => setSelectedIcon(option.name)}
                role="radio"
                type="button"
                title={option.label}
                variant="secondary"
              >
                <Icon size={20} />
              </Button>
            );
          })}
        </div>
      </div>
      <div className={styles.categoryPreviewCard}>
        <span className={styles.categoryPreviewIcon} style={{ backgroundColor: selectedColor }}>
          <SelectedIcon size={18} />
        </span>
        <div>
          <strong>{categoryName || "Nova categoria"}</strong>
          <span>Preview da categoria</span>
        </div>
      </div>
      <FieldGroup>
        <Field label="Ideal"><PercentInput name="allocationPercentage" step="0.1" defaultValue={numberText(editing, "allocationPercentage")} /></Field>
        <Field label="Limite"><MoneyInput name="maxLimit" step="0.01" defaultValue={numberText(editing, "maxLimit")} /></Field>
      </FieldGroup>
      <FormActions editing={Boolean(props.editing)} onCancel={props.onCancel} />
    </Form>
  );
}

function IncomeForm(props: {
  editing: Record<string, unknown> | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}) {
  const editing = props.editing ?? {};
  const initialType =
    text(editing, "recurrenceType", booleanText(editing, "isRecurring") === "true" ? "MONTHLY" : "NONE") || "NONE";
  const initialDurationType = numberText(editing, "recurrenceCount") ? "COUNT" : "PERMANENT";
  const [recurrenceType, setRecurrenceType] = useState(initialType);
  const [durationType, setDurationType] = useState(initialDurationType);
  const fallbackDate = text(editing, "date");
  const fallbackDay = fallbackDate ? new Date(fallbackDate).getDate() : new Date().getDate();
  const fallbackWeekday = fallbackDate ? new Date(fallbackDate).getDay() : new Date().getDay();
  const fallbackMonth = fallbackDate ? new Date(fallbackDate).getMonth() + 1 : new Date().getMonth() + 1;
  const showMonthlyStart = recurrenceType === "MONTHLY" && durationType !== "PERMANENT";
  const showGenericStart =
    recurrenceType !== "NONE" &&
    recurrenceType !== "MONTHLY" &&
    !(recurrenceType === "WEEKLY" && durationType === "PERMANENT");
  const weeklyStartLabel = durationType === "COUNT" ? "Data da 1ª parcela" : "Início";

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    normalizeIncomeFormBeforeSubmit(event.currentTarget, recurrenceType, durationType);
    props.onSubmit(event);
  }

  return (
    <Form key={text(editing, "id", "new")} onSubmit={handleSubmit}>
      <input name="isRecurring" type="hidden" value={recurrenceType === "NONE" ? "false" : "true"} />
      <FieldGroup>
        <Field label="Nome"><StyledInput name="description" defaultValue={text(editing, "description")} required /></Field>
        <Field label="Valor"><MoneyInput name="amount" step="0.01" defaultValue={numberText(editing, "amount")} required /></Field>
      </FieldGroup>
      <Field fullWidth label="Descrição (opcional)">
        <Textarea
          className="min-h-20 resize-y"
          defaultValue={text(editing, "notes")}
          name="notes"
          placeholder="Ex.: Cliente ACME, depositado via PIX, NF pendente..."
        />
      </Field>
      <FieldGroup>
        <Field label="Recorrência">
          <StyledSelect
                        name="recurrenceType"
            onChange={(event) => setRecurrenceType(event.target.value)}
            value={recurrenceType}
          >
            <option value="NONE">Isolada</option>
            <option value="WEEKLY">Semanal</option>
            <option value="BIWEEKLY">Quinzenal</option>
            <option value="MONTHLY">Mensal</option>
            <option value="YEARLY">Anual</option>
          </StyledSelect>
        </Field>
        {recurrenceType === "NONE" ? (
          <Field label="Data"><StyledInput name="date" type="date" defaultValue={dateInput(text(editing, "date"))} required /></Field>
        ) : null}
      </FieldGroup>
      <FieldGroup>
        {showGenericStart ? (
          <Field label={recurrenceType === "WEEKLY" ? weeklyStartLabel : "Início"}>
            <StyledInput name="date" type="date" defaultValue={dateInput(text(editing, "date"))} required />
          </Field>
        ) : null}
        {showMonthlyStart ? (
          <Field label="Início (mês)">
            <StyledInput
              defaultValue={monthInput(text(editing, "date"))}
              name="startMonth"
              required
              type="month"
            />
          </Field>
        ) : null}
        {recurrenceType === "WEEKLY" ? (
          <Field label="Dia da semana">
            <StyledSelect name="recurrenceDay" defaultValue={numberText(editing, "recurrenceDay", String(fallbackWeekday))}>
              <option value="0">Domingo</option>
              <option value="1">Segunda</option>
              <option value="2">Terça</option>
              <option value="3">Quarta</option>
              <option value="4">Quinta</option>
              <option value="5">Sexta</option>
              <option value="6">Sábado</option>
            </StyledSelect>
          </Field>
        ) : null}
        {recurrenceType === "BIWEEKLY" || recurrenceType === "MONTHLY" ? (
          <Field label={recurrenceType === "BIWEEKLY" ? "Primeiro dia do ciclo" : "Dia do mês"}>
            <StyledInput name="recurrenceDay" type="number" min="1" max="31" defaultValue={numberText(editing, "recurrenceDay", String(fallbackDay))} required />
          </Field>
        ) : null}
        {recurrenceType === "YEARLY" ? (
          <Field label="Dia">
            <StyledInput name="recurrenceDay" type="number" min="1" max="31" defaultValue={numberText(editing, "recurrenceDay", String(fallbackDay))} required />
          </Field>
        ) : null}
      </FieldGroup>
      {recurrenceType === "YEARLY" ? (
        <Field label="Mês">
          <StyledInput name="recurrenceMonth" type="number" min="1" max="12" defaultValue={numberText(editing, "recurrenceMonth", String(fallbackMonth))} required />
        </Field>
      ) : null}
      {recurrenceType !== "NONE" ? (
        <>
          <Field label="Duração">
            <StyledSelect
              onChange={(event) => setDurationType(event.target.value)}
              value={durationType}
            >
              <option value="PERMANENT">Permanente</option>
              <option value="COUNT">Quantidade de recebimentos</option>
            </StyledSelect>
          </Field>
          {durationType === "COUNT" ? (
            <Field label="Quantidade">
              <StyledInput
                min="1"
                name="recurrenceCount"
                placeholder="Ex.: 2 parcelas"
                type="number"
                defaultValue={numberText(editing, "recurrenceCount")}
                required
              />
            </Field>
          ) : null}
        </>
      ) : null}
      <FormActions editing={Boolean(props.editing)} onCancel={props.onCancel} />
    </Form>
  );
}

function FixedExpenseForm(props: {
  categories: Category[];
  editing: Record<string, unknown> | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}) {
  const editing = props.editing ?? {};
  const initialType = text(editing, "recurrenceType", "MONTHLY");
  const initialAmount = numberText(editing, "amount");
  const initialVariationMargin = numberText(editing, "variationMargin", "0");
  const [recurrenceType, setRecurrenceType] = useState(initialType);
  const [amountPreviewValue, setAmountPreviewValue] = useState(initialAmount);
  const [variationPreviewValue, setVariationPreviewValue] = useState(initialVariationMargin);
  const fallbackDate = text(editing, "startDate");
  const fallbackDay = numberText(editing, "recurrenceDay", numberText(editing, "dueDay", fallbackDate ? String(new Date(fallbackDate).getDate()) : String(new Date().getDate())));
  const fallbackWeekday = numberText(editing, "recurrenceDay", fallbackDate ? String(new Date(fallbackDate).getDay()) : String(new Date().getDay()));
  const fallbackMonth = numberText(editing, "recurrenceMonth", fallbackDate ? String(new Date(fallbackDate).getMonth() + 1) : String(new Date().getMonth() + 1));
  const amountPreview = Number(amountPreviewValue);
  const variationPreview = Number(variationPreviewValue);
  const hasVariationPreview = Number.isFinite(amountPreview) && amountPreview > 0 && Number.isFinite(variationPreview) && variationPreview > 0;
  const lowerPreview = amountPreview * (1 - variationPreview / 100);
  const upperPreview = amountPreview * (1 + variationPreview / 100);

  return (
    <Form key={text(editing, "id", "new")} onSubmit={props.onSubmit}>
      <Field label="Descrição"><StyledInput name="description" defaultValue={text(editing, "description")} required /></Field>
      <FieldGroup>
        <Field label="Valor">
          <MoneyInput
            name="amount"
            onChange={(event) => setAmountPreviewValue(event.target.value)}
            step="0.01"
            value={amountPreviewValue}
            required
          />
        </Field>
        <Field label="Margem de variação">
          <PercentInput
            name="variationMargin"
            onChange={(event) => setVariationPreviewValue(event.target.value)}
            step="0.1"
            value={variationPreviewValue}
          />
        </Field>
      </FieldGroup>
      <div className={styles.variationInlinePreview}>
        {hasVariationPreview
          ? `Varia entre ${formatCurrency(lowerPreview)} e ${formatCurrency(upperPreview)}`
          : "Informe valor e margem para ver a variação"}
      </div>
      <FieldGroup>
        <Field label="Recorrência">
          <StyledSelect name="recurrenceType" onChange={(event) => setRecurrenceType(event.target.value)} value={recurrenceType}>
            <option value="WEEKLY">Semanal</option>
            <option value="BIWEEKLY">Quinzenal</option>
            <option value="MONTHLY">Mensal</option>
            <option value="YEARLY">Anual</option>
          </StyledSelect>
        </Field>
        <Field label="Categoria"><CategorySelect categories={props.categories} defaultValue={text(editing, "categoryId")} required /></Field>
      </FieldGroup>
      <FieldGroup>
        {recurrenceType === "WEEKLY" ? (
          <Field label="Dia da semana">
            <StyledSelect name="recurrenceDay" defaultValue={fallbackWeekday}>
              <option value="0">Domingo</option>
              <option value="1">Segunda</option>
              <option value="2">Terça</option>
              <option value="3">Quarta</option>
              <option value="4">Quinta</option>
              <option value="5">Sexta</option>
              <option value="6">Sábado</option>
            </StyledSelect>
          </Field>
        ) : null}
        {recurrenceType === "BIWEEKLY" || recurrenceType === "MONTHLY" ? (
          <Field label={recurrenceType === "BIWEEKLY" ? "Primeiro dia do ciclo" : "Dia do mês"}>
            <StyledInput name="recurrenceDay" type="number" min="1" max="31" defaultValue={fallbackDay} required />
          </Field>
        ) : null}
        {recurrenceType === "YEARLY" ? (
          <>
            <Field label="Dia">
              <StyledInput name="recurrenceDay" type="number" min="1" max="31" defaultValue={fallbackDay} required />
            </Field>
            <Field label="Mês">
              <StyledInput name="recurrenceMonth" type="number" min="1" max="12" defaultValue={fallbackMonth} required />
            </Field>
          </>
        ) : null}
      </FieldGroup>
      <FieldGroup>
        <Field label="Início opcional"><StyledInput name="startDate" type="date" defaultValue={dateInput(text(editing, "startDate"))} /></Field>
        <Field label="Fim opcional"><StyledInput name="endDate" type="date" defaultValue={dateInput(text(editing, "endDate"))} /></Field>
      </FieldGroup>
      <Field label="Status">
        <StyledSelect name="isActive" defaultValue={booleanText(editing, "isActive", "true")}>
          <option value="true">Ativo</option>
          <option value="false">Inativo</option>
        </StyledSelect>
      </Field>
      <Field label="Reserva de emergência">
        <StyledSelect name="isEmergencyReserve" defaultValue={booleanText(editing, "isEmergencyReserve", "false")}>
          <option value="false">Não</option>
          <option value="true">Sim — prioridade no fluxo mensal</option>
        </StyledSelect>
      </Field>
      <FormActions editing={Boolean(props.editing)} onCancel={props.onCancel} />
    </Form>
  );
}

function TransactionForm(props: {
  categories: Category[];
  editing: Record<string, unknown> | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}) {
  const editing = props.editing ?? {};
  return (
    <Form key={text(editing, "id", "new")} onSubmit={props.onSubmit}>
      <Field label="Descrição"><StyledInput name="description" defaultValue={text(editing, "description")} required /></Field>
      <FieldGroup>
        <Field label="Valor"><MoneyInput name="amount" step="0.01" defaultValue={numberText(editing, "amount")} required /></Field>
        <Field label="Data"><StyledInput name="date" type="date" defaultValue={dateInput(text(editing, "date"))} required /></Field>
      </FieldGroup>
      <FieldGroup>
        <Field label="Tipo">
          <StyledSelect name="type" defaultValue={text(editing, "type", "OUTFLOW")} required>
            <option value="OUTFLOW">Saída</option>
            <option value="INFLOW">Entrada</option>
          </StyledSelect>
        </Field>
        <Field label="Categoria"><CategorySelect categories={props.categories} defaultValue={text(editing, "categoryId")} required /></Field>
      </FieldGroup>
      <FormActions editing={Boolean(props.editing)} onCancel={props.onCancel} />
    </Form>
  );
}

function DebtForm(props: {
  categories: Category[];
  editing: Record<string, unknown> | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}) {
  const editing = props.editing ?? {};
  return (
    <Form key={text(editing, "id", "new")} onSubmit={props.onSubmit}>
      <Field label="Descrição"><StyledInput name="description" defaultValue={text(editing, "description")} required /></Field>
      <FieldGroup>
        <Field label="Valor"><MoneyInput name="amount" step="0.01" defaultValue={numberText(editing, "amount")} required /></Field>
        <Field label="Data / início"><StyledInput name="date" type="date" defaultValue={dateInput(text(editing, "date"))} required /></Field>
      </FieldGroup>
      <FieldGroup>
        <Field label="Recorrência">
          <StyledSelect name="isRecurring" defaultValue={booleanText(editing, "isRecurring")}>
            <option value="false">Isolada</option>
            <option value="true">Recorrente</option>
          </StyledSelect>
        </Field>
        <Field label="Dia recorrente"><StyledInput name="dueDay" type="number" min="1" max="31" defaultValue={numberText(editing, "dueDay")} /></Field>
      </FieldGroup>
      <FieldGroup>
        <Field label="Categoria"><CategorySelect categories={props.categories} defaultValue={text(editing, "categoryId")} /></Field>
        <Field label="Fim opcional"><StyledInput name="endDate" type="date" defaultValue={dateInput(text(editing, "endDate"))} /></Field>
      </FieldGroup>
      <Field label="Status">
        <StyledSelect name="isPaid" defaultValue={booleanText(editing, "isPaid")}>
          <option value="false">Pendente</option>
          <option value="true">Paga</option>
        </StyledSelect>
      </Field>
      <FormActions editing={Boolean(props.editing)} onCancel={props.onCancel} />
    </Form>
  );
}

function InstallmentForm(props: {
  cards: Card[];
  categories: Category[];
  editing: Record<string, unknown> | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}) {
  const editing = props.editing ?? {};
  const initialMethod = text(editing, "paymentMethod", "CARD") as PaymentMethod;
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    initialMethod === "CASH" ? "CASH" : "CARD"
  );

  return (
    <Form key={text(editing, "id", "new")} onSubmit={props.onSubmit}>
      <Field label="Descrição"><StyledInput name="description" defaultValue={text(editing, "description")} required /></Field>
      <FieldGroup>
        <Field label="Valor total"><MoneyInput name="totalAmount" step="0.01" defaultValue={numberText(editing, "totalAmount")} required /></Field>
        <Field label="Total de parcelas"><StyledInput name="totalInstallments" type="number" min="1" defaultValue={numberText(editing, "totalInstallments")} required /></Field>
      </FieldGroup>
      <FieldGroup>
        <Field
          hint="Use 1 se começa agora. Ex.: 6 se já pagou cinco parcelas de doze."
          label="Parcela atual"
        >
          <StyledInput
            name="currentInstallment"
            type="number"
            min="1"
            defaultValue={numberText(editing, "currentInstallment", "1")}
          />
        </Field>
        <Field hint="Data de cobrança desta parcela." label="Início"><StyledInput name="startDate" type="date" defaultValue={dateInput(text(editing, "startDate"))} required /></Field>
      </FieldGroup>
      <FieldGroup>
        <Field label="Método de pagamento">
          <StyledSelect
            name="paymentMethod"
            onChange={(event) => setPaymentMethod(event.target.value === "CASH" ? "CASH" : "CARD")}
            required
            value={paymentMethod}
          >
            <option value="CASH">Dinheiro</option>
            <option value="CARD">Cartão</option>
          </StyledSelect>
        </Field>
        <Field label="Categoria"><CategorySelect categories={props.categories} defaultValue={text(editing, "categoryId")} required /></Field>
      </FieldGroup>
      <Field label="Detalhes">
        <StyledInput
          name="paymentMethodDescription"
          defaultValue={text(editing, "paymentMethodDescription")}
          placeholder="Ex.: PIX todo dia 10, débito automático, fatura do Nubank..."
        />
      </Field>
      {paymentMethod === "CARD" ? (
        <Field label="Cartão"><CardSelect cards={props.cards} defaultValue={text(editing, "cardId")} required /></Field>
      ) : (
        <input name="cardId" type="hidden" value="" />
      )}
      <FormActions editing={Boolean(props.editing)} onCancel={props.onCancel} />
    </Form>
  );
}

function InvoiceForm(props: {
  cards: Card[];
  editing: Record<string, unknown> | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}) {
  const editing = props.editing ?? {};
  return (
    <Form key={text(editing, "id", "new")} onSubmit={props.onSubmit}>
      <Field label="Cartão"><CardSelect cards={props.cards} defaultValue={text(editing, "cardId")} required /></Field>
      <FieldGroup>
        <Field label="Mês"><StyledInput name="month" type="number" min="1" max="12" defaultValue={numberText(editing, "month")} required /></Field>
        <Field label="Ano"><StyledInput name="year" type="number" min="2000" defaultValue={numberText(editing, "year", String(new Date().getFullYear()))} required /></Field>
      </FieldGroup>
      <FieldGroup>
        <Field label="Valor esperado"><MoneyInput name="expectedAmount" step="0.01" defaultValue={numberText(editing, "expectedAmount")} /></Field>
        <Field label="Valor real"><MoneyInput name="realAmount" step="0.01" defaultValue={numberText(editing, "realAmount")} required /></Field>
      </FieldGroup>
      <Field label="Valor real confirmado pelo usuário">
        <StyledSelect name="realAmountOverridden" defaultValue={booleanText(editing, "realAmountOverridden", "true")}>
          <option value="true">Sim — prevalece na projeção</option>
          <option value="false">Não — usar esperado quando disponível</option>
        </StyledSelect>
      </Field>
      <Field label="Status">
        <StyledSelect name="status" defaultValue={text(editing, "status", "ABERTA")}>
          <option value="ABERTA">Aberta</option>
          <option value="FECHADA">Fechada</option>
          <option value="PAGA">Paga</option>
        </StyledSelect>
      </Field>
      <FormActions editing={Boolean(props.editing)} onCancel={props.onCancel} />
    </Form>
  );
}

function CategorySelect({
  categories,
  defaultValue,
  onChange,
  required,
  value,
}: {
  categories: Category[];
  defaultValue?: string;
  onChange?: (categoryId: string) => void;
  required?: boolean;
  value?: string;
}) {
  const emptyLabel = onChange ? "Todas" : required ? "Selecione" : "Sem categoria";

  return (
    <StyledSelect
            defaultValue={onChange ? undefined : defaultValue ?? ""}
      name={onChange ? undefined : "categoryId"}
      onChange={onChange ? (event) => onChange(event.target.value) : undefined}
      required={required}
      value={onChange ? value ?? "" : undefined}
    >
      <option value="">{emptyLabel}</option>
      {categories.map((category) => (
        <option key={category.id} value={category.id}>{category.name}</option>
      ))}
    </StyledSelect>
  );
}

function CardOptionLabel({ color, name }: { color: string; name: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
      <span>{name}</span>
    </span>
  );
}

function CardSelect({
  cards,
  defaultValue,
  onChange,
  required,
  value,
}: {
  cards: Card[];
  defaultValue?: string;
  onChange?: (cardId: string) => void;
  required?: boolean;
  value?: string;
}) {
  const emptyLabel = onChange ? "Todos" : required ? "Selecione" : "Sem cartão";
  const [internalValue, setInternalValue] = useState(() => defaultValue ?? "");
  const selectedValue = value === undefined ? internalValue : (value ?? "");
  const selectedCard = cards.find((card) => card.id === selectedValue);

  function updateValue(nextValue: string | null) {
    if (nextValue === null) {
      return;
    }

    if (value === undefined) {
      setInternalValue(nextValue);
    }

    onChange?.(nextValue);
  }

  return (
    <>
      {!onChange ? <input name="cardId" type="hidden" value={selectedValue} required={required} /> : null}
      <Select onValueChange={updateValue} value={selectedValue}>
        <SelectTrigger>
          <SelectValue>
            {selectedCard ? (
              <CardOptionLabel color={selectedCard.color} name={selectedCard.name} />
            ) : (
              emptyLabel
            )}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="">{emptyLabel}</SelectItem>
          {cards.map((card) => (
            <SelectItem key={card.id} value={card.id}>
              <CardOptionLabel color={card.color} name={card.name} />
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </>
  );
}

function CardsTable({
  cards,
  collectionLinks,
  onEdit,
  onDelete,
}: {
  cards: Card[];
  collectionLinks: Record<string, Link>;
  onEdit: (item: Card) => void;
  onDelete: (id: string) => void;
}) {
  if (!cards.length) return <EmptyTableState />;
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <ColumnHead kind="card" />
          <ColumnHead kind="money" label="Limite" />
          <ColumnHead kind="dueDay" label="Fechamento" />
          <ColumnHead kind="dueDay" />
          <ColumnHead kind="actions" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {cards.map((card) => (
          <TableRow key={card.id}>
            <TextCell>
              <CardTag color={card.color} name={card.name} />
            </TextCell>
            <MoneyCell value={card.limit} />
            <DueDayCell day={card.closingDay} />
            <DueDayCell day={card.dueDay} />
            <ActionsCell
              onDelete={
                itemAllowsDelete("cards", asRecord(card), collectionLinks) ? () => onDelete(card.id) : undefined
              }
              onEdit={itemAllowsUpdate("cards", asRecord(card), collectionLinks) ? () => onEdit(card) : undefined}
            />
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function CategoriesTable({
  categories,
  allocations,
  collectionLinks,
  onEdit,
  onDelete,
}: {
  categories: Category[];
  allocations: CategoryAllocation[];
  collectionLinks: Record<string, Link>;
  onEdit: (item: Category) => void;
  onDelete: (id: string) => void;
}) {
  if (!categories.length) return <EmptyTableState />;
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <ColumnHead kind="category" />
          <ColumnHead kind="percent" />
          <ColumnHead icon={columnIcons.remaining} kind="money" label="Restante" />
          <ColumnHead kind="money" label="Diário" />
          <ColumnHead kind="actions" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {categories.map((category) => {
          const allocation = allocations.find((item) => item.id === category.id);
          const CategoryIcon = getCategoryIcon(category.icon);
          return (
            <TableRow key={category.id}>
              <TextCell>
                <CategoryTag color={category.color} icon={CategoryIcon} name={category.name} />
              </TextCell>
              <TextCell>{category.maxLimit ? formatCurrency(category.maxLimit) : `${category.allocationPercentage ?? 0}%`}</TextCell>
              {allocation?.remaining == null ? (
                <TextCell className="text-muted-foreground">-</TextCell>
              ) : (
                <MoneyCell value={allocation.remaining} />
              )}
              {allocation?.dailyAllowance == null ? (
                <TextCell className="text-muted-foreground">-</TextCell>
              ) : (
                <MoneyCell value={allocation.dailyAllowance} />
              )}
              <ActionsCell
                onDelete={
                  itemAllowsDelete("categories", asRecord(category), collectionLinks)
                    ? () => onDelete(category.id)
                    : undefined
                }
                onEdit={
                  itemAllowsUpdate("categories", asRecord(category), collectionLinks)
                    ? () => onEdit(category)
                    : undefined
                }
              />
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

function incomeSubtitle(income: Income) {
  const notes = income.notes?.trim();
  if (notes) return notes;
  return income.isRecurring ? "Recorrente" : "Isolada";
}

function IncomeRow({
  income,
  collectionLinks,
  onEdit,
  onDelete,
}: {
  income: Income;
  collectionLinks: Record<string, Link>;
  onEdit: (item: Income) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <TableRow>
      <DescriptionCell subtitle={incomeSubtitle(income)} title={income.description} />
      <MoneyCell tone="positive" value={income.amount} />
      <TextCell>
        <RecurrenceTag income={income} />
      </TextCell>
      <ActionsCell
        onDelete={
          itemAllowsDelete("incomes", asRecord(income), collectionLinks) ? () => onDelete(income.id) : undefined
        }
        onEdit={itemAllowsUpdate("incomes", asRecord(income), collectionLinks) ? () => onEdit(income) : undefined}
      />
    </TableRow>
  );
}

function IncomeInstallmentGroup({
  income,
  collectionLinks,
  onEdit,
  onDelete,
}: {
  income: Income;
  collectionLinks: Record<string, Link>;
  onEdit: (item: Income) => void;
  onDelete: (id: string) => void;
}) {
  const installments = useMemo(() => buildIncomeInstallments(income), [income]);
  const remainingTotal = useMemo(() => incomeInstallmentRemainingTotal(income), [income]);
  const pendingCount = installments.filter((installment) => !installment.isPaid).length;
  const [open, setOpen] = useState(false);

  return (
    <>
      <TableRow>
        <DescriptionCell
          subtitle={incomeSubtitle(income)}
          title={
            <span className={styles.incomeExpandTitle}>
              {income.description}
              <button
                aria-expanded={open}
                aria-label={open ? "Recolher parcelas" : "Expandir parcelas"}
                className={styles.incomeExpandBtn}
                onClick={() => setOpen((current) => !current)}
                type="button"
              >
                {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
              </button>
            </span>
          }
        />
        <MoneyCell tone="positive" value={incomeInstallmentPlanTotal(income)} />
        <TextCell>
          <RecurrenceTag income={income} />
        </TextCell>
        <ActionsCell
          onDelete={
            itemAllowsDelete("incomes", asRecord(income), collectionLinks) ? () => onDelete(income.id) : undefined
          }
          onEdit={itemAllowsUpdate("incomes", asRecord(income), collectionLinks) ? () => onEdit(income) : undefined}
        />
      </TableRow>
      {open ? (
        <>
          {installments.map((installment) => (
            <TableRow
              className={installment.isPaid ? styles.incomeInstallmentRowPaid : undefined}
              key={`${income.id}-${installment.number}`}
            >
              <DescriptionCell
                className={styles.incomeInstallmentCell}
                subtitle={formatDate(installment.date)}
                title={
                  <span className={styles.incomeInstallmentTitle}>
                    Parcela {installment.number}
                    {installment.isPaid ? (
                      <CheckCircle2
                        aria-label="Recebida"
                        className={styles.incomeInstallmentPaidIcon}
                        size={15}
                        strokeWidth={2.25}
                      />
                    ) : null}
                  </span>
                }
              />
              <MoneyCell tone={installment.isPaid ? undefined : "positive"} value={installment.amount} />
              <TextCell>
                <span
                  className={
                    installment.isPaid ? styles.incomeInstallmentStatusPaid : styles.incomeInstallmentStatusPending
                  }
                >
                  {installment.isPaid ? "Recebida" : "A receber"}
                </span>
              </TextCell>
              <TableCell />
            </TableRow>
          ))}
          <TableRow className={styles.incomeInstallmentSummary}>
            <DescriptionCell
              className={styles.incomeInstallmentCell}
              subtitle={
                pendingCount > 0
                  ? `${pendingCount} parcela${pendingCount > 1 ? "s" : ""} a receber`
                  : "Todas as parcelas foram recebidas"
              }
              title="Total restante"
            />
            <MoneyCell tone={remainingTotal > 0 ? "positive" : undefined} value={remainingTotal} />
            <TableCell colSpan={2} />
          </TableRow>
        </>
      ) : null}
    </>
  );
}

function IncomesTable({
  incomes,
  collectionLinks,
  emptyMessage,
  onEdit,
  onDelete,
}: {
  incomes: Income[];
  collectionLinks: Record<string, Link>;
  emptyMessage?: string;
  onEdit: (item: Income) => void;
  onDelete: (id: string) => void;
}) {
  if (!incomes.length) return <EmptyTableState message={emptyMessage} />;
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <ColumnHead kind="description" />
          <ColumnHead kind="money" />
          <ColumnHead kind="recurrence" />
          <ColumnHead kind="actions" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {incomes.map((income) =>
          incomeIsInstallmentPlan(income) ? (
            <IncomeInstallmentGroup
              collectionLinks={collectionLinks}
              income={income}
              key={income.id}
              onDelete={onDelete}
              onEdit={onEdit}
            />
          ) : (
            <IncomeRow
              collectionLinks={collectionLinks}
              income={income}
              key={income.id}
              onDelete={onDelete}
              onEdit={onEdit}
            />
          )
        )}
      </TableBody>
    </Table>
  );
}

function TransactionsTable({
  transactions,
  collectionLinks,
  compact,
  onEdit,
  onDelete,
}: {
  transactions: Transaction[];
  collectionLinks?: Record<string, Link>;
  compact?: boolean;
  onEdit: (item: Transaction) => void;
  onDelete?: (id: string) => void;
}) {
  if (!transactions.length) return <EmptyTableState />;
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <ColumnHead kind="description" />
          <ColumnHead kind="category" />
          <ColumnHead kind="date" />
          <ColumnHead kind="money" />
          <ColumnHead kind="actions" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {transactions.map((transaction) => (
          <TableRow key={transaction.id}>
            <DescriptionCell
              subtitle={
                transaction.card ? (
                  <CardTag color={transaction.card.color} name={transaction.card.name} />
                ) : (
                  transaction.type === "INFLOW" ? "Entrada" : "Conta"
                )
              }
              title={transaction.description}
            />
            <TextCell>
              {transaction.category ? (
                <CategoryTag
                  color={transaction.category.color}
                  icon={getCategoryIcon(transaction.category?.icon)}
                  name={transaction.category.name}
                />
              ) : (
                "-"
              )}
            </TextCell>
            <DateCell value={transaction.date} />
            <MoneyCell
              tone={transaction.type === "INFLOW" ? "positive" : "negative"}
              value={transaction.amount}
            />
            <ActionsCell
              onDelete={
                compact || !onDelete || !collectionLinks || !itemAllowsDelete("transactions", asRecord(transaction), collectionLinks)
                  ? undefined
                  : () => onDelete(transaction.id)
              }
              onEdit={
                !collectionLinks || !itemAllowsUpdate("transactions", asRecord(transaction), collectionLinks)
                  ? undefined
                  : () => onEdit(transaction)
              }
            />
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function fixedExpenseEffectiveAmount(expense: FixedExpense) {
  const upperMargin = Math.abs(expense.variationMargin);
  return expense.amount * (1 + upperMargin / 100);
}

function FixedExpensesTotalBar({ count, total }: { count: number; total: number }) {
  return (
    <div className={styles.fixedExpensesTotal}>
      <span className={styles.fixedExpensesTotalLabel}>
        Total{count ? ` · ${count} ${count === 1 ? "gasto" : "gastos"}` : ""}
      </span>
      <strong className={styles.fixedExpensesTotalValue}>{formatCurrency(total)}</strong>
    </div>
  );
}

function FixedExpensesTable({
  expenses,
  collectionLinks,
  markPaymentAvailable,
  onEdit,
  onDelete,
  onPaymentChange,
  summary,
}: {
  expenses: FixedExpense[];
  collectionLinks: Record<string, Link>;
  markPaymentAvailable: boolean;
  onEdit: (item: FixedExpense) => void;
  onDelete: (id: string) => void;
  onPaymentChange: (item: FixedExpense, isPaid: boolean) => void;
  summary?: { count: number; total: number };
}) {
  const total = summary?.total ?? expenses.reduce((sum, expense) => sum + fixedExpenseEffectiveAmount(expense), 0);
  const count = summary?.count ?? expenses.length;

  if (!count) {
    return (
      <>
        <EmptyTableState />
        <FixedExpensesTotalBar count={0} total={total} />
      </>
    );
  }

  const currentDate = new Date();
  const currentMonth = currentDate.getMonth() + 1;
  const currentYear = currentDate.getFullYear();

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <ColumnHead icon={columnIcons.expense} kind="description" label="Gasto" />
          <ColumnHead kind="category" />
          <ColumnHead icon={columnIcons.forecast} kind="money" label="Valor previsto" />
          <ColumnHead kind="recurrence" />
          <ColumnHead kind="status" label="Mês atual" />
          <ColumnHead kind="actions" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {expenses.map((expense) => {
          const isPaid = Boolean(
            expense.payments?.some(
              (payment) => payment.month === currentMonth && payment.year === currentYear && payment.isPaid
            )
          );

          return (
            <TableRow key={expense.id}>
              <DescriptionCell subtitle={expense.isActive ? "Ativa" : "Inativa"} title={expense.description} />
              <TextCell>
                <CategoryTag
                  color={expense.category.color}
                  icon={getCategoryIcon(expense.category?.icon)}
                  name={expense.category.name}
                />
              </TextCell>
              <MoneyCell
                subtitle={`margem +${Math.abs(expense.variationMargin)}%`}
                tone="negative"
                value={fixedExpenseEffectiveAmount(expense)}
              />
              <TextCell>
                <ExpenseRecurrenceTag expense={expense} />
              </TextCell>
              <TableCell>
                {markPaymentAvailable && canMarkFixedPayment(expense) ? (
                  <PaymentStatusSelect
                    isPaid={isPaid}
                    onChange={(nextIsPaid) => onPaymentChange(expense, nextIsPaid)}
                  />
                ) : (
                  <span className={isPaid ? "badge badge-success" : "badge badge-warning"}>
                    {isPaid ? "Pago" : "Pendente"}
                  </span>
                )}
              </TableCell>
              <ActionsCell
                onDelete={
                  itemAllowsDelete("fixed", asRecord(expense), collectionLinks) ? () => onDelete(expense.id) : undefined
                }
                onEdit={
                  itemAllowsUpdate("fixed", asRecord(expense), collectionLinks) ? () => onEdit(expense) : undefined
                }
              />
            </TableRow>
          );
        })}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell className="font-semibold text-foreground" colSpan={2}>
            Total · {count} {count === 1 ? "gasto" : "gastos"}
          </TableCell>
          <TableCell className="amount-negative text-base font-bold tabular-nums">
            {formatCurrency(total)}
          </TableCell>
          <TableCell colSpan={3} />
        </TableRow>
      </TableFooter>
    </Table>
  );
}

function installmentPurchaseNote(installment: Installment) {
  const note = installment.paymentMethodDescription?.trim();
  if (!note || installment.paymentMethod !== "CARD") return undefined;
  return note;
}

function InstallmentPaymentCell({ installment }: { installment: Installment }) {
  if (installment.paymentMethod === "CARD" && installment.card) {
    return (
      <TextCell>
        <CardTag color={installment.card.color} name={installment.card.name} />
      </TextCell>
    );
  }

  const note = installment.paymentMethodDescription?.trim();

  return (
    <TextCell>
      <CardTag color="#111827" name={paymentMethodLabel(installment.paymentMethod)} />
      {note ? <div className="mt-1 max-w-[11rem] text-xs leading-snug text-muted-foreground">{note}</div> : null}
    </TextCell>
  );
}

function InstallmentProgressCell({ installment }: { installment: Installment }) {
  const { paid, total, remaining, progress } = getInstallmentProgress(installment);

  return (
    <TextCell>
      <div className={styles.installmentProgress}>
        <div className={styles.installmentProgressMeta}>
          <span className={styles.installmentProgressCount}>
            {paid}/{total}
          </span>
          <span className={styles.installmentProgressRemaining}>{remaining} restantes</span>
        </div>
        <div aria-hidden className={styles.installmentProgressBar}>
          <div className={styles.installmentProgressFill} style={{ width: `${progress}%` }} />
        </div>
      </div>
    </TextCell>
  );
}

function InstallmentParcelGroup({
  installment,
  collectionLinks,
  compact,
  installmentPaymentAvailable,
  onEdit,
  onDelete,
  onParcelPaymentChange,
}: {
  installment: Installment;
  collectionLinks?: Record<string, Link>;
  compact?: boolean;
  installmentPaymentAvailable?: boolean;
  onEdit: (item: Installment) => void;
  onDelete?: (id: string) => void;
  onParcelPaymentChange?: (installment: Installment, installmentNumber: number, isPaid: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const parcels = getInstallmentParcels(installment);
  const pendingCount = parcels.filter((parcel) => !parcel.isPaid).length;
  const canMarkPayment = Boolean(
    installmentPaymentAvailable && canMarkInstallmentPayment(installment) && onParcelPaymentChange
  );
  const end = new Date(installment.startDate);
  end.setMonth(end.getMonth() + installment.totalInstallments - installment.currentInstallment);
  const purchaseNote = installmentPurchaseNote(installment);

  return (
    <>
      <TableRow>
        <DescriptionCell
          subtitle={purchaseNote}
          title={
            <span className={styles.incomeExpandTitle}>
              {installment.description}
              <button
                aria-expanded={open}
                aria-label={open ? "Recolher parcelas" : "Expandir parcelas"}
                className={styles.incomeExpandBtn}
                onClick={() => setOpen((current) => !current)}
                type="button"
              >
                {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
              </button>
            </span>
          }
        />
        <TextCell>
          <CategoryTag
            color={installment.category.color}
            icon={getCategoryIcon(installment.category?.icon)}
            name={installment.category.name}
          />
        </TextCell>
        <MoneyCell
          subtitle={`total ${formatCurrency(installment.totalAmount)}`}
          tone="negative"
          value={installment.amountPerInstallment}
        />
        <InstallmentPaymentCell installment={installment} />
        <InstallmentProgressCell installment={installment} />
        <MonthYearCell month={end.getMonth() + 1} year={end.getFullYear()} />
        <ActionsCell
          onDelete={
            compact || !onDelete || !collectionLinks || !itemAllowsDelete("installments", asRecord(installment), collectionLinks)
              ? undefined
              : () => onDelete(installment.id)
          }
          onEdit={
            !collectionLinks || !itemAllowsUpdate("installments", asRecord(installment), collectionLinks)
              ? undefined
              : () => onEdit(installment)
          }
        />
      </TableRow>
      {open
        ? parcels.map((parcel) => (
            <TableRow
              className={parcel.isPaid ? styles.incomeInstallmentRowPaid : undefined}
              key={`${installment.id}-${parcel.number}`}
            >
              <DescriptionCell
                className={styles.incomeInstallmentCell}
                subtitle={formatMonthYear(parcel.month, parcel.year)}
                title={
                  <span className={styles.incomeInstallmentTitle}>
                    Parcela {parcel.number}
                    {parcel.isPaid ? (
                      <CheckCircle2
                        aria-label="Paga"
                        className={styles.incomeInstallmentPaidIcon}
                        size={15}
                        strokeWidth={2.25}
                      />
                    ) : null}
                  </span>
                }
              />
              <MoneyCell tone="negative" value={installment.amountPerInstallment} />
              <TextCell>
                <div className="flex flex-col items-start gap-1">
                  {canMarkPayment ? (
                    <PaymentStatusSelect
                      isPaid={parcel.isPaid}
                      onChange={(nextIsPaid) => onParcelPaymentChange!(installment, parcel.number, nextIsPaid)}
                    />
                  ) : (
                    <PaymentStatusSelect isPaid={parcel.isPaid} readOnly />
                  )}
                  {installment.paymentMethod === "CARD" && parcel.invoiceId ? (
                    <RouterLink
                      className="text-[0.6875rem] font-medium text-muted-foreground underline underline-offset-2 hover:text-foreground"
                      to={hrefForInvoice({
                        invoiceId: parcel.invoiceId,
                        month: parcel.month,
                        year: parcel.year,
                        cardId: installment.cardId,
                      })}
                    >
                      Ver fatura
                    </RouterLink>
                  ) : null}
                </div>
              </TextCell>
              <TableCell colSpan={3} />
            </TableRow>
          ))
        : null}
      {open && parcels.length > 0 ? (
        <TableRow className={styles.incomeInstallmentSummary}>
          <DescriptionCell
            className={styles.incomeInstallmentCell}
            subtitle={
              pendingCount > 0
                ? `${pendingCount} parcela${pendingCount > 1 ? "s" : ""} pendente${pendingCount > 1 ? "s" : ""}`
                : "Todas as parcelas foram pagas"
            }
            title="Resumo"
          />
          <InstallmentProgressCell installment={installment} />
          <TableCell colSpan={4} />
        </TableRow>
      ) : null}
    </>
  );
}

function InstallmentsTotalBar({
  count,
  monthLabel,
  monthTotal,
  remainingTotal,
}: {
  count: number;
  monthLabel: string;
  monthTotal: number;
  remainingTotal: number;
}) {
  return (
    <div className={styles.installmentsSummary}>
      <span className={styles.installmentsSummaryMeta}>
        {count} {count === 1 ? "parcelamento filtrado" : "parcelamentos filtrados"}
      </span>
      <div className={styles.installmentsSummaryGrid}>
        <div className={styles.installmentsSummaryItem}>
          <span className={styles.installmentsSummaryLabel}>Parcela · {monthLabel}</span>
          <strong className={styles.installmentsSummaryValue}>{formatCurrency(monthTotal)}</strong>
        </div>
        <div className={styles.installmentsSummaryItem}>
          <span className={styles.installmentsSummaryLabel}>Total restante</span>
          <strong className={cn(styles.installmentsSummaryValue, "amount-negative")}>
            {formatCurrency(remainingTotal)}
          </strong>
        </div>
      </div>
    </div>
  );
}

function InstallmentsTable({
  installments,
  collectionLinks,
  compact,
  emptyMessage,
  installmentPaymentAvailable,
  onEdit,
  onDelete,
  onParcelPaymentChange,
  summary,
}: {
  installments: Installment[];
  collectionLinks?: Record<string, Link>;
  compact?: boolean;
  emptyMessage?: string;
  installmentPaymentAvailable?: boolean;
  onEdit: (item: Installment) => void;
  onDelete?: (id: string) => void;
  onParcelPaymentChange?: (installment: Installment, installmentNumber: number, isPaid: boolean) => void;
  summary?: {
    count: number;
    monthLabel: string;
    monthTotal: number;
    remainingTotal: number;
  };
}) {
  const count = summary?.count ?? installments.length;
  const monthLabel =
    summary?.monthLabel ??
    new Intl.DateTimeFormat("pt-BR", { month: "short", year: "numeric" }).format(new Date());
  const monthTotal =
    summary?.monthTotal ??
    installments.reduce((sum, installment) => sum + installment.amountPerInstallment, 0);
  const remainingTotal =
    summary?.remainingTotal ??
    installments.reduce((sum, installment) => {
      const { remaining } = getInstallmentProgress(installment);
      return sum + remaining * installment.amountPerInstallment;
    }, 0);

  if (!installments.length) {
    return (
      <>
        <EmptyTableState message={emptyMessage} />
        <InstallmentsTotalBar
          count={count}
          monthLabel={monthLabel}
          monthTotal={monthTotal}
          remainingTotal={remainingTotal}
        />
      </>
    );
  }

  return (
    <>
    <Table>
      <TableHeader>
        <TableRow>
          <ColumnHead icon={columnIcons.expense} kind="description" label="Compra" />
          <ColumnHead kind="category" />
          <ColumnHead kind="money" label="Parcela/mês" />
          <ColumnHead kind="card" label="Pagamento" />
          <ColumnHead kind="installment" label="Progresso" />
          <ColumnHead kind="date" label="Término" />
          <ColumnHead kind="actions" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {installments.map((installment) => (
          <InstallmentParcelGroup
            collectionLinks={collectionLinks}
            compact={compact}
            installment={installment}
            installmentPaymentAvailable={installmentPaymentAvailable}
            key={installment.id}
            onDelete={onDelete}
            onEdit={onEdit}
            onParcelPaymentChange={onParcelPaymentChange}
          />
        ))}
      </TableBody>
    </Table>
    <InstallmentsTotalBar
      count={count}
      monthLabel={monthLabel}
      monthTotal={monthTotal}
      remainingTotal={remainingTotal}
    />
    </>
  );
}

function InvoiceTimeline({
  invoices,
  allInvoices,
  collectionLinks,
  highlightedInvoiceId,
  monthLabel,
  onDelete,
  onEdit,
  onNextMonth,
  onPreviousMonth,
  totalAmount,
}: {
  invoices: Invoice[];
  allInvoices?: Invoice[];
  collectionLinks: Record<string, Link>;
  highlightedInvoiceId?: string | null;
  monthLabel: string;
  onDelete: (id: string) => void;
  onEdit: (item: Invoice) => void;
  onNextMonth: () => void;
  onPreviousMonth: () => void;
  totalAmount: number;
}) {
  const statsInvoices = allInvoices ?? invoices;
  const paidCount = statsInvoices.filter((invoice) => invoice.status === "PAGA").length;
  const openCount = statsInvoices.length - paidCount;

  useEffect(() => {
    if (!highlightedInvoiceId) {
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      const element = document.getElementById(`invoice-${highlightedInvoiceId}`);
      if (!element) {
        return;
      }

      element.scrollIntoView({ behavior: "smooth", block: "center" });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [highlightedInvoiceId, invoices]);

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 p-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Timeline mensal</div>
          <h3 className="m-0 mt-1 text-lg font-semibold capitalize text-foreground">{monthLabel}</h3>
          <p className="m-0 mt-1 text-sm text-muted-foreground">
            {statsInvoices.length} fatura{statsInvoices.length === 1 ? "" : "s"} · {formatCurrency(totalAmount)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={onPreviousMonth} type="button" variant="secondary">
            <ChevronLeft size={16} />
            Mês anterior
          </Button>
          <Button onClick={onNextMonth} type="button" variant="secondary">
            Próximo mês
            <ChevronRight size={16} />
          </Button>
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        <UiCard size="sm">
          <CardHeader>
            <CardTitle>Total do mês</CardTitle>
          </CardHeader>
          <CardContent className="text-xl font-bold">{formatCurrency(totalAmount)}</CardContent>
        </UiCard>
        <UiCard size="sm">
          <CardHeader>
            <CardTitle>Em aberto</CardTitle>
          </CardHeader>
          <CardContent className="text-xl font-bold">{openCount}</CardContent>
        </UiCard>
        <UiCard size="sm">
          <CardHeader>
            <CardTitle>Pagas</CardTitle>
          </CardHeader>
          <CardContent className="text-xl font-bold">{paidCount}</CardContent>
        </UiCard>
      </div>

      {invoices.length ? (
        <div className="relative grid gap-3 pl-5 before:absolute before:bottom-2 before:left-2 before:top-2 before:w-px before:bg-border">
          {invoices.map((invoice) => (
            <div
              className={cn(
                "relative rounded-xl border border-border bg-card p-4 shadow-sm",
                highlightedInvoiceId === invoice.id && styles.invoiceTimelineHighlight
              )}
              id={`invoice-${invoice.id}`}
              key={invoice.id}
            >
              <span className="absolute -left-[1.1rem] top-5 size-3 rounded-full border-2 border-background bg-primary" />
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="m-0 text-base font-semibold text-foreground">
                      <CardTag color={invoice.card.color} name={invoice.card.name} />
                    </h4>
                    <span
                      className={`badge ${
                        invoice.status === "PAGA"
                          ? "badge-success"
                          : invoice.status === "FECHADA"
                            ? "badge-warning"
                            : ""
                      }`}
                    >
                      {invoice.status}
                    </span>
                  </div>
                  <p className="m-0 mt-1 text-sm text-muted-foreground">
                    Fatura de {String(invoice.month).padStart(2, "0")}/{invoice.year}
                  </p>
                  <p className="m-0 mt-2 inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
                    <CalendarDays size={14} />
                    Vence em {formatDate(invoiceDueDate(invoice).toISOString())}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-xs text-muted-foreground">Esperado</div>
                  <div className="text-sm font-semibold text-foreground">
                    {invoice.expectedAmount != null ? formatCurrency(invoice.expectedAmount) : "—"}
                  </div>
                  <div className="mt-2 text-xs text-muted-foreground">Real</div>
                  <div className="text-lg font-bold text-foreground">{formatCurrency(invoice.realAmount)}</div>
                  {invoice.expectedAmount != null ? (
                    <div className="mt-1 text-xs text-muted-foreground">
                      Dif. {formatCurrency(invoice.realAmount - invoice.expectedAmount)}
                    </div>
                  ) : null}
                  <Actions
                    onDelete={
                      itemAllowsDelete("invoices", asRecord(invoice), collectionLinks)
                        ? () => onDelete(invoice.id)
                        : undefined
                    }
                    onEdit={
                      itemAllowsUpdate("invoices", asRecord(invoice), collectionLinks)
                        ? () => onEdit(invoice)
                        : undefined
                    }
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-border bg-background p-6 text-center text-sm text-muted-foreground">
          Nenhuma fatura encontrada para este mês com os filtros atuais.
        </div>
      )}
    </div>
  );
}

function InvoicesTable({
  invoices,
  collectionLinks,
  compact,
  onEdit,
  onDelete,
}: {
  invoices: Invoice[];
  collectionLinks?: Record<string, Link>;
  compact?: boolean;
  onEdit: (item: Invoice) => void;
  onDelete?: (id: string) => void;
}) {
  if (!invoices.length) return <EmptyTableState />;
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <ColumnHead kind="card" />
          <ColumnHead kind="month" />
          <ColumnHead kind="status" />
          <ColumnHead kind="money" label="Valor real" />
          <ColumnHead kind="actions" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {invoices.map((invoice) => (
          <TableRow key={invoice.id}>
            <TextCell>
              <CardTag color={invoice.card.color} name={invoice.card.name} />
            </TextCell>
            <MonthYearCell month={invoice.month} year={invoice.year} />
            <StatusCell label={invoice.status} tone={invoiceStatusTone(invoice.status)} />
            <MoneyCell tone="negative" value={invoice.realAmount} />
            <ActionsCell
              onDelete={
                compact || !onDelete || !collectionLinks || !itemAllowsDelete("invoices", asRecord(invoice), collectionLinks)
                  ? undefined
                  : () => onDelete(invoice.id)
              }
              onEdit={
                !collectionLinks || !itemAllowsUpdate("invoices", asRecord(invoice), collectionLinks)
                  ? undefined
                  : () => onEdit(invoice)
              }
            />
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function DebtsTable({
  debts,
  collectionLinks,
  onEdit,
  onDelete,
}: {
  debts: Debt[];
  collectionLinks: Record<string, Link>;
  onEdit: (item: Debt) => void;
  onDelete: (id: string) => void;
}) {
  if (!debts.length) return <EmptyTableState />;
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <ColumnHead icon={columnIcons.debt} kind="description" label="Dívida" />
          <ColumnHead kind="category" />
          <ColumnHead kind="date" label="Quando" />
          <ColumnHead kind="status" />
          <ColumnHead kind="actions" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {debts.map((debt) => (
          <TableRow key={debt.id}>
            <DescriptionCell subtitle={formatCurrency(debt.amount)} title={debt.description} />
            <TextCell>
              {debt.category ? (
                <CategoryTag
                  color={debt.category.color}
                  icon={getCategoryIcon(debt.category?.icon)}
                  name={debt.category.name}
                />
              ) : (
                "-"
              )}
            </TextCell>
            {debt.isRecurring ? (
              <TextCell className="text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="size-3.5 shrink-0 text-muted-foreground/80" />
                  Todo dia {debt.dueDay ?? new Date(debt.date).getDate()}
                </span>
              </TextCell>
            ) : (
              <DateCell value={debt.date} />
            )}
            <StatusCell label={debt.isPaid ? "Paga" : "Pendente"} tone={debtStatusTone(debt.isPaid)} />
            <ActionsCell
              onDelete={
                itemAllowsDelete("debts", asRecord(debt), collectionLinks) ? () => onDelete(debt.id) : undefined
              }
              onEdit={itemAllowsUpdate("debts", asRecord(debt), collectionLinks) ? () => onEdit(debt) : undefined}
            />
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
