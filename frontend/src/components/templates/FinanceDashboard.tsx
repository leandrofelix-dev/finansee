import { apiFetchJson, followLink } from "@/lib/api-client";
import { useApiDiscovery } from "@/context/ApiDiscoveryContext";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Settings2,
} from "lucide-react";
import { Button } from "@/components/atoms/Button";
import { FinancialPeriodNavigator } from "@/components/organismos/dashboard/FinancialPeriodNavigator";
import { PatrimonyOverviewHeader } from "@/components/organismos/dashboard/PatrimonyOverviewHeader";
import { computeFinanceScore } from "@/components/organismos/dashboard/FinanceScore";
import { MetricCards } from "@/components/organismos/dashboard/MetricCards";
import { dismissToast, notify } from "@/components/organismos/AppToast";
import { CrudPanel, type CrudPanelPagination } from "@/components/moleculas/CrudPanel";
import {
  CrudPageSkeleton,
  DashboardOverviewSkeleton,
  ChartsOverviewSkeleton,
} from "@/components/moleculas/PageSkeletons";
import { FormScreen } from "@/components/moleculas/FormScreen";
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
  MoneyCell,
  StatusCell,
  TableMoneyFooter,
  TextCell,
} from "@/components/moleculas/TableColumns";
import { formatDate } from "@/lib/format";
import { IncomeForm } from "@/components/moleculas/forms/IncomeForm";
import { InstallmentForm } from "@/components/moleculas/forms/InstallmentForm";
import { CardForm } from "@/components/moleculas/forms/CardForm";
import { CategoryForm } from "@/components/moleculas/forms/CategoryForm";
import { DebtForm } from "@/components/moleculas/forms/DebtForm";
import { FixedExpenseForm } from "@/components/moleculas/forms/FixedExpenseForm";
import { FixedExpensesOverview } from "@/components/organismos/dashboard/FixedExpensesOverview";
import { InstallmentsOverview } from "@/components/organismos/dashboard/InstallmentsOverview";
import { TransactionsOverview } from "@/components/organismos/dashboard/TransactionsOverview";
import { InvoiceForm } from "@/components/moleculas/forms/InvoiceForm";
import { TransactionForm } from "@/components/moleculas/forms/TransactionForm";
import { installmentFilterShowCard } from "@finances/shared-types";
import { text } from "@/components/moleculas/forms/form-utils";
import { OverviewTab } from "@/components/templates/dashboard/tabs/OverviewTab";
import {
  InstallmentsTable,
  InvoiceTimeline,
} from "@/components/templates/dashboard/tables/installment-invoice-tables";
import { useDashboardData } from "@/components/templates/dashboard/hooks/useDashboardData";
import { CategoryMultiSelect } from "@/components/moleculas/CategoryMultiSelect";
import { CardSelect } from "@/components/moleculas/forms/EntitySelects";
import { PaymentStatusSelect } from "@/components/moleculas/PaymentStatusSelect";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/atoms/table";
import { MonthInput, StyledSelect, Field } from "@/components/moleculas/FormControls";
import dashboardStyles from "@/components/organismos/dashboard/dashboard.module.css";
import { useDashboardNavigation } from "@/context/DashboardNavigationContext";
import { usePagination } from "@/hooks/usePagination";
import { useSortedPagination } from "@/lib/table-sort";
import {
  cardSortComparators,
  createCategorySortComparators,
  debtSortComparators,
  createFixedExpenseSortComparators,
  incomeSortComparators,
  installmentSortComparators,
  invoiceSortComparators,
  transactionSortComparators,
} from "@/lib/crud-table-sort";
import type { TableSortBinding } from "@/lib/table-sort";
import { incomeRecurrenceLabel } from "@/lib/api-helpers";
import {
  emptyResourceFilters,
  filterResetKey as collectionFilterResetKey,
  filtersAreActive,
  type ResourceFilters,
} from "@/lib/collection-filters";
import {
  incomeHasUpcomingReceipt,
  buildIncomeInstallments,
  incomeIsInstallmentPlan,
  compareIncomesByRecurrenceType,
  incomeInstallmentPlanTotal,
  incomeInstallmentRemainingTotal,
  buildPeriodIncomeReceipts,
  periodRangeFromAdvice,
} from "@/lib/income-receipts";
import { computePeriodMetricTotals } from "@/lib/period-metrics";
import { buildPeriodOutflowReceipts, fixedExpenseMaxAmountForPeriod } from "@/lib/period-outflows";
import { reserveBalanceAsOf, viewDateForPeriod } from "@/lib/reserve-balance";
import type {
  Card,
  Category,
  CategoryAllocation,
  CrudResource,
  DashboardTab as Tab,
  Debt,
  FixedExpense,
  Income,
  Installment,
  Invoice,
  Transaction,
} from "@/types/domain";
import {
  installmentIsFinished,
} from "@/lib/installment-progress";
import { getCategoryIcon } from "@/lib/category-icons";
import type { PatrimonyView } from "@/lib/patrimony-views";
import {
  COLLECTION_REL,
  canMarkFixedPayment,
  collectionAllowsCreate,
  debtPaymentLink,
  fixedExpensePaymentLink,
  installmentPaymentLink,
  itemAllowsDelete,
  itemAllowsUpdate,
  itemCrudLinks,
} from "@/lib/hateoas-helpers";
import { getFinancialPeriodPaymentKey } from "@/lib/financial-period-payment";
import {
  currentFinancialPeriodMonth,
  dashboardReferenceDateForMonth,
  financialPeriodMonth,
  readPinnedFinancialPeriod,
  shiftFinancialPeriodMonth,
  writePinnedFinancialPeriod,
} from "@/lib/financial-period-navigation";
import { hrefForTab } from "@/lib/navigation";
import {
  clearGlobalSearchParams,
  filterItemsByRecordId,
  readGlobalSearchParams,
} from "@/lib/global-search";
import type { Link } from "@/types/hateoas";
import { cn } from "@/lib/utils";
import styles from "./FinanceDashboard.module.css";

type Editing = {
  resource: CrudResource;
  id: string;
  item: Record<string, unknown>;
} | null;

const formCopy: Record<
  CrudResource,
  { create: string; edit: string; description?: string }
> = {
  cards: { create: "Novo cartão", edit: "Editar cartão" },
  categories: { create: "Nova categoria", edit: "Editar categoria" },
  incomes: { create: "Nova entrada", edit: "Editar entrada" },
  transactions: {
    create: "Novo gasto",
    edit: "Editar gasto",
    description: "informe valor, data e categoria",
  },
  fixed: { create: "Novo fixo", edit: "Editar fixo" },
  installments: { create: "Novo parcelamento", edit: "Editar parcelamento" },
  invoices: { create: "Nova fatura", edit: "Editar fatura" },
  debts: { create: "Nova dívida", edit: "Editar dívida" },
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

function toCrudPagination<T>(
  pagination: ReturnType<typeof usePagination<T>> | ReturnType<typeof useSortedPagination<T, string>>
): CrudPanelPagination {
  return {
    onPageChange: pagination.setPage,
    onPageSizeChange: pagination.setPageSize,
    page: pagination.page,
    pageSize: pagination.pageSize,
    totalItems: pagination.totalItems,
    totalPages: pagination.totalPages,
  };
}

const monthFormatter = new Intl.DateTimeFormat("pt-BR", {
  month: "long",
  year: "numeric",
});

function formToObject(form: HTMLFormElement) {
  return Object.fromEntries(new FormData(form).entries());
}

function asRecord(item: unknown): Record<string, unknown> {
  return item && typeof item === "object" ? (item as Record<string, unknown>) : {};
}

type FinanceDashboardProps = {
  initialTab?: Tab;
  surface?: "dashboard" | "charts";
};

export function FinanceDashboard(props: FinanceDashboardProps) {
  const { user } = useApiDiscovery();
  return <AccountFinanceDashboard key={user?.id} {...props} userId={user?.id} />;
}

function AccountFinanceDashboard({
  initialTab = "overview",
  surface = "dashboard",
  userId,
}: FinanceDashboardProps & { userId?: string }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigation = useDashboardNavigation();
  const { links: meLinks, reload: reloadDiscovery } = useApiDiscovery();
  const [activeTab, setActiveTab] = useState<Tab>(() => visibleTabFor(initialTab));
  const [editing, setEditing] = useState<Editing>(null);
  const [creating, setCreating] = useState<CrudResource | null>(null);
  const [draftFilters, setDraftFilters] = useState<Partial<Record<CrudResource, ResourceFilters>>>({});
  const [showPastIncomes, setShowPastIncomes] = useState(false);
  const [showFinishedInstallments, setShowFinishedInstallments] = useState(false);
  const [invoiceMonth, setInvoiceMonth] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });
  const [highlightedInvoiceId, setHighlightedInvoiceId] = useState<string | null>(null);
  const [recalculatingInvoices, setRecalculatingInvoices] = useState(false);
  const [pinnedPeriod, setPinnedPeriod] = useState(() => readPinnedFinancialPeriod(userId));
  const [viewedPeriod, setViewedPeriod] = useState(pinnedPeriod);
  const [patrimonyView, setPatrimonyView] = useState<PatrimonyView>("reserve");
  const previousGlobalQueryRef = useRef<string | null>(null);
  const dashboardReferenceDate = dashboardReferenceDateForMonth(viewedPeriod);

  const {
    adviceLoading,
    appliedFilters,
    collectionLinks,
    data,
    filteringResource,
    loadData,
    loadResource,
    loading,
  } = useDashboardData(meLinks, dashboardReferenceDate);

  const navigateToTab = useCallback((tab: Tab) => {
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

  const reloadAfterMutation = useCallback(async () => {
    await loadData();
    const resource = activeTab === "overview" ? null : activeTab;
    if (resource && filtersAreActive(appliedFilters[resource] ?? emptyResourceFilters)) {
      await loadResource(resource, appliedFilters[resource] ?? emptyResourceFilters);
    }
  }, [activeTab, appliedFilters, loadData, loadResource]);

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
    const { mes: month, ano: year } = getFinancialPeriodPaymentKey(data.advice?.periodo);
    const currentPayment = expense.pagamentos?.find(
      (payment) => payment.mes === month && payment.ano === year
    );

    if (Boolean(currentPayment?.pago) === nextIsPaid) {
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
      await followLink(paymentLink, { pago: nextIsPaid, mes: month, ano: year });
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

  async function setDebtPayment(debt: Debt, nextIsPaid: boolean) {
    if (!debt.recorrente) {
      return;
    }

    const { mes, ano } = getFinancialPeriodPaymentKey(data.advice?.periodo);
    const currentPayment = debt.pagamentos?.find((payment) => payment.mes === mes && payment.ano === ano);

    if (Boolean(currentPayment?.pago) === nextIsPaid) {
      return;
    }

    const toastId = `debt-payment-${debt.id}`;
    const paymentLink = debtPaymentLink(meLinks?.[COLLECTION_REL.debts]?.href, debt.id);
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
      title: nextIsPaid ? "Marcando dívida como paga..." : "Marcando dívida como pendente...",
      type: "loading",
    });

    try {
      await followLink(paymentLink, { pago: nextIsPaid, mes, ano });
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
      title: nextIsPaid ? "Dívida marcada como paga no período" : "Dívida marcada como pendente",
      type: "success",
    });
  }

  async function setInstallmentParcelPayment(
    installment: Installment,
    installmentNumber: number,
    nextIsPaid: boolean
  ) {
    const currentParcel = installment.parcelas?.find((parcel) => parcel.numero === installmentNumber);
    if (Boolean(currentParcel?.pago) === nextIsPaid) {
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
      await followLink(paymentLink, { numeroParcela: installmentNumber, pago: nextIsPaid });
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

  async function setInvoicePaymentStatus(invoice: Invoice, nextIsPaid: boolean) {
    const targetStatus = nextIsPaid ? "PAGA" : "ABERTA";
    if (invoice.status === targetStatus) {
      return;
    }

    const toastId = `invoice-payment-${invoice.id}`;
    const updateLink = itemCrudLinks(collectionLinks.invoices, invoice.id).update;
    if (!updateLink) {
      notify({
        id: toastId,
        title: "Não foi possível atualizar a fatura",
        type: "error",
      });
      return;
    }

    notify({
      id: toastId,
      title: nextIsPaid ? "Marcando fatura como paga..." : "Marcando fatura como aberta...",
      type: "loading",
    });

    try {
      await followLink(updateLink, {
        cartaoId: invoice.cartaoId,
        mes: invoice.mes,
        ano: invoice.ano,
        valorReal: invoice.valorReal,
        ...(invoice.valorEsperado != null ? { valorEsperado: invoice.valorEsperado } : {}),
        valorRealManual: invoice.valorRealManual ?? true,
        status: targetStatus,
      });
    } catch {
      notify({
        id: toastId,
        title: "Não foi possível atualizar a fatura",
        type: "error",
      });
      return;
    }

    await reloadAfterMutation();
    notify({
      id: toastId,
      title: nextIsPaid ? "Fatura marcada como paga" : "Fatura marcada como pendente",
      type: "success",
    });
  }

  async function setInvoicePaymentById(invoiceId: string, nextIsPaid: boolean) {
    const invoice = data.invoices.find((item) => item.id === invoiceId);
    if (!invoice) {
      notify({
        title: "Fatura não encontrada. Recarregue a página e tente novamente.",
        type: "error",
      });
      return;
    }

    await setInvoicePaymentStatus(invoice, nextIsPaid);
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

  useEffect(() => {
    if (searchParams.get("create") !== "1" || activeTab === "overview") {
      return;
    }

    setEditing(null);
    setCreating(activeTab as CrudResource);

    const next = new URLSearchParams(searchParams);
    next.delete("create");
    setSearchParams(next, { replace: true });
  }, [activeTab, searchParams, setSearchParams]);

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
    if (searchParams.has("gsq") || searchParams.has("gsid")) {
      setSearchParams(clearGlobalSearchParams(searchParams), { replace: true });
    }
  }

  const totals = data.advice?.totais;
  const periodRange = useMemo(
    () => periodRangeFromAdvice(data.advice?.periodo),
    [data.advice?.periodo]
  );
  const periodIncomeReceipts = useMemo(() => {
    if (!periodRange) return [];
    return buildPeriodIncomeReceipts(data.incomes, periodRange);
  }, [data.incomes, periodRange]);
  const periodExpenseReceipts = useMemo(() => {
    if (!periodRange) return [];
    return buildPeriodOutflowReceipts({
      debts: data.debts,
      fixedExpenses: data.fixedExpenses,
      installments: data.installments,
      invoices: data.invoices,
      period: periodRange,
      periodo: data.advice?.periodo,
      reserveMovements: data.reserveMovements,
      transactions: data.transactions,
    });
  }, [
    data.advice?.periodo,
    data.debts,
    data.fixedExpenses,
    data.installments,
    data.invoices,
    data.reserveMovements,
    data.transactions,
    periodRange,
  ]);
  const periodMetrics = useMemo(() => {
    const daysRemaining = data.advice?.diasRestantes ?? 1;
    if (!periodRange) {
      return {
        incomeTotal: totals?.rendaDisponivel ?? 0,
        expenseTotal: totals?.saidasPeriodo ?? 0,
        projectedTotal: totals?.saldoFimMes ?? 0,
        dailyAllowance: data.advice?.gastoDiarioSaudavel ?? totals?.limiteDiarioDiversos ?? 0,
      };
    }

    return computePeriodMetricTotals({
      daysRemaining,
      expenseReceipts: periodExpenseReceipts,
      incomeReceipts: periodIncomeReceipts,
    });
  }, [
    data.advice?.diasRestantes,
    data.advice?.gastoDiarioSaudavel,
    periodExpenseReceipts,
    periodIncomeReceipts,
    periodRange,
    totals?.limiteDiarioDiversos,
    totals?.rendaDisponivel,
    totals?.saidasPeriodo,
    totals?.saldoFimMes,
  ]);
  const reservePlanIds = useMemo(
    () =>
      new Set(
        data.fixedExpenses.filter((expense) => expense.reservaEmergencia).map((expense) => expense.id)
      ),
    [data.fixedExpenses]
  );
  const periodCommittedOutflows = useMemo(
    () =>
      periodExpenseReceipts
        .filter((receipt) => {
          if (receipt.kind === "fixo") {
            return !reservePlanIds.has(receipt.resourceId);
          }
          return (
            receipt.kind === "fatura" || receipt.kind === "parcela" || receipt.kind === "divida"
          );
        })
        .reduce((sum, receipt) => sum + receipt.amount, 0),
    [periodExpenseReceipts, reservePlanIds]
  );
  const periodReserveAmount = useMemo(() => {
    if (!periodRange) {
      return totals?.reservaEmergencia ?? 0;
    }

    return reserveBalanceAsOf(data.reserveMovements, viewDateForPeriod(periodRange));
  }, [data.reserveMovements, periodRange, totals?.reservaEmergencia]);
  const reserveTargetProgress = useMemo(() => {
    if (!totals?.metaReservaValor) {
      return null;
    }

    const targetAmount = totals.metaReservaValor;
    const remaining = Math.max(0, targetAmount - periodReserveAmount);
    const progress = targetAmount > 0 ? Math.min(1, periodReserveAmount / targetAmount) : 0;

    return {
      marginPercent: totals.metaReservaMargemPercent ?? 20,
      months: totals.metaReservaMeses ?? 3,
      progress,
      remaining,
      targetAmount,
    };
  }, [
    periodReserveAmount,
    totals?.metaReservaMargemPercent,
    totals?.metaReservaMeses,
    totals?.metaReservaValor,
  ]);
  const financeScore = useMemo(
    () =>
      computeFinanceScore({
        availableForMisc: Math.max(0, periodMetrics.projectedTotal),
        committedOutflows: periodCommittedOutflows,
        daysRemaining: data.advice?.diasRestantes ?? 1,
        periodDays: data.advice?.diasPeriodo ?? data.advice?.diasRestantes ?? 1,
        projected: periodMetrics.projectedTotal,
        reserveAmount: periodReserveAmount,
        reserveEvolution: data.advice?.evolucaoReserva?.pontos ?? [],
        reserveTarget: reserveTargetProgress,
        reserveTargetAmount: totals?.metaReservaValor ?? null,
        reserveTargetMonths: totals?.metaReservaMeses ?? null,
        spendableIncome: periodMetrics.incomeTotal,
      }),
    [
      data.advice?.diasPeriodo,
      data.advice?.diasRestantes,
      data.advice?.evolucaoReserva?.pontos,
      periodCommittedOutflows,
      periodMetrics.incomeTotal,
      periodMetrics.projectedTotal,
      periodReserveAmount,
      reserveTargetProgress,
      totals?.metaReservaMeses,
      totals?.metaReservaValor,
    ]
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
      data.invoices.filter(
        (invoice) =>
          invoice.mes === invoiceMonth.getMonth() + 1 &&
          invoice.ano === invoiceMonth.getFullYear()
      ),
    [data.invoices, invoiceMonth]
  );

  const categorySortComparators = useMemo(
    () => createCategorySortComparators(data.advice?.alocacoesCategorias ?? []),
    [data.advice?.alocacoesCategorias]
  );

  const fixedPaymentPeriod = getFinancialPeriodPaymentKey(data.advice?.periodo);
  const fixedSortComparators = useMemo(
    () => createFixedExpenseSortComparators(fixedPaymentPeriod),
    [fixedPaymentPeriod.ano, fixedPaymentPeriod.mes]
  );

  const globalSearch = readGlobalSearchParams(searchParams);
  const globalSearchActive = Boolean(globalSearch.query);
  const globalRecordId = globalSearch.recordId;

  const filterForGlobalRecord = useCallback(
    <T extends { id: string }>(items: T[], resource: CrudResource) =>
      filterItemsByRecordId(items, globalRecordId, globalSearchActive && activeTab === resource),
    [activeTab, globalRecordId, globalSearchActive]
  );

  const cardsSource = useMemo(
    () => filterForGlobalRecord(data.cards, "cards"),
    [data.cards, filterForGlobalRecord]
  );
  const categoriesSource = useMemo(
    () => filterForGlobalRecord(data.categories, "categories"),
    [data.categories, filterForGlobalRecord]
  );
  const incomesSource = useMemo(
    () => filterForGlobalRecord(visibleIncomes, "incomes"),
    [visibleIncomes, filterForGlobalRecord]
  );
  const transactionsSource = useMemo(
    () => filterForGlobalRecord(data.transactions, "transactions"),
    [data.transactions, filterForGlobalRecord]
  );
  const fixedSource = useMemo(
    () => filterForGlobalRecord(data.fixedExpenses, "fixed"),
    [data.fixedExpenses, filterForGlobalRecord]
  );
  const installmentsSource = useMemo(() => {
    const source =
      globalSearchActive && globalRecordId && activeTab === "installments"
        ? data.installments
        : visibleInstallments;

    return filterForGlobalRecord(source, "installments");
  }, [
    activeTab,
    data.installments,
    filterForGlobalRecord,
    globalRecordId,
    globalSearchActive,
    visibleInstallments,
  ]);
  const invoicesSource = useMemo(
    () =>
      [...filterForGlobalRecord(timelineInvoices, "invoices")].sort(
        (left, right) => invoiceSortComparators.card(left, right)
      ),
    [timelineInvoices, filterForGlobalRecord]
  );
  const debtsSource = useMemo(
    () => filterForGlobalRecord(data.debts, "debts"),
    [data.debts, filterForGlobalRecord]
  );

  const cardsPagination = useSortedPagination(cardsSource, cardSortComparators, {
    resetKey: collectionFilterResetKey(resourceAppliedFilters("cards")),
    screenKey: "cards",
  });
  const categoriesPagination = useSortedPagination(categoriesSource, categorySortComparators, {
    resetKey: collectionFilterResetKey(resourceAppliedFilters("categories")),
    screenKey: "categories",
  });
  const incomesPagination = useSortedPagination(incomesSource, incomeSortComparators, {
    resetKey: `${collectionFilterResetKey(resourceAppliedFilters("incomes"))}&past=${showPastIncomes}`,
    screenKey: "incomes",
  });
  const transactionsPagination = useSortedPagination(transactionsSource, transactionSortComparators, {
    resetKey: collectionFilterResetKey(resourceAppliedFilters("transactions")),
    screenKey: "transactions",
  });
  const fixedPagination = useSortedPagination(fixedSource, fixedSortComparators, {
    resetKey: `${collectionFilterResetKey(resourceAppliedFilters("fixed"))}&period=${fixedPaymentPeriod.ano}-${fixedPaymentPeriod.mes}`,
    screenKey: "fixed",
  });
  const installmentsPagination = useSortedPagination(installmentsSource, installmentSortComparators, {
    resetKey: `${collectionFilterResetKey(resourceAppliedFilters("installments"))}&finished=${showFinishedInstallments}`,
    screenKey: "installments",
  });
  const invoicesPagination = useSortedPagination(invoicesSource, invoiceSortComparators, {
    resetKey: `${collectionFilterResetKey(resourceAppliedFilters("invoices"))}&month=${invoiceMonth.getFullYear()}-${invoiceMonth.getMonth()}`,
    screenKey: "invoices",
  });
  const debtsPagination = useSortedPagination(debtsSource, debtSortComparators, {
    resetKey: collectionFilterResetKey(resourceAppliedFilters("debts")),
    screenKey: "debts",
  });

  useEffect(() => {
    const { query: gsq } = readGlobalSearchParams(searchParams);

    if (activeTab === "overview") {
      previousGlobalQueryRef.current = gsq || null;
      return;
    }

    const resource = activeTab as CrudResource;
    const previous = previousGlobalQueryRef.current;

    if (gsq === previous) {
      return;
    }

    if (gsq) {
      const filters = { ...emptyResourceFilters, q: gsq };
      setDraftFilters((current) => ({ ...current, [resource]: filters }));
      void loadResource(resource, filters);
    } else if (previous) {
      setDraftFilters((current) => ({ ...current, [resource]: emptyResourceFilters }));
      void loadResource(resource, emptyResourceFilters);
    }

    previousGlobalQueryRef.current = gsq || null;
  }, [activeTab, loadResource, searchParams]);

  useEffect(() => {
    const invoiceId = searchParams.get("invoiceId");
    if (!invoiceId || activeTab !== "invoices" || !data.invoices.length) {
      return;
    }

    const invoice = data.invoices.find((item) => item.id === invoiceId);
    const monthParam = searchParams.get("month");
    const yearParam = searchParams.get("year");

    if (invoice) {
      const targetMonth = new Date(invoice.ano, invoice.mes - 1, 1);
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

  const fixedExpensesSummary = useMemo(() => {
    const fixoReceipts = periodExpenseReceipts.filter((receipt) => receipt.kind === "fixo");
    return {
      count: fixoReceipts.length,
      periodLabel: data.advice?.periodo?.rotulo ?? "atual",
      total: fixoReceipts.reduce((sum, receipt) => sum + receipt.amount, 0),
    };
  }, [data.advice?.periodo?.rotulo, periodExpenseReceipts]);

  const fixedPeriodAmountById = useMemo(() => {
    const amounts = new Map<string, number>();
    for (const receipt of periodExpenseReceipts) {
      if (receipt.kind !== "fixo") {
        continue;
      }
      amounts.set(receipt.resourceId, (amounts.get(receipt.resourceId) ?? 0) + receipt.amount);
    }
    return amounts;
  }, [periodExpenseReceipts]);

  const incomesPeriodSummary = useMemo(
    () => ({
      periodLabel: data.advice?.periodo?.rotulo ?? "atual",
      total: data.advice?.totais.rendaDisponivel ?? 0,
    }),
    [data.advice?.periodo?.rotulo, data.advice?.totais.rendaDisponivel]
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
      return <TransactionForm cards={data.cards} categories={data.categories} editing={formEditing} onSubmit={(event) => submit("transactions", event)} onCancel={onCancel} />;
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

  function renderMetricCards({
    hideScoreOnMobile = false,
    showMetrics = true,
  }: {
    hideScoreOnMobile?: boolean;
    showMetrics?: boolean;
  } = {}) {
    if (!totals) return null;

    return (
      <MetricCards
        availableForMisc={Math.max(0, periodMetrics.projectedTotal)}
        committedOutflows={periodCommittedOutflows}
        dailySpendingAllowance={periodMetrics.dailyAllowance}
        daysRemaining={data.advice?.diasRestantes ?? 1}
        debts={data.debts}
        expense={periodMetrics.expenseTotal}
        financeScore={financeScore}
        fixedExpenses={data.fixedExpenses}
        hideScoreOnMobile={hideScoreOnMobile}
        income={periodMetrics.incomeTotal}
        incomes={data.incomes}
        installments={data.installments}
        invoices={data.invoices}
        period={data.advice?.periodo}
        periodDays={data.advice?.diasPeriodo ?? data.advice?.diasRestantes ?? 1}
        periodLabel={data.advice?.periodo?.rotulo ?? "atual"}
        projected={periodMetrics.projectedTotal}
        reserveAmount={periodReserveAmount}
        reserveMovements={data.reserveMovements}
        reserveTarget={reserveTargetProgress}
        showMetrics={showMetrics}
        transactions={data.transactions}
      />
    );
  }

  if (loading && !shouldShowFormScreen) {
    return (
      <div className={styles.page}>
        {surface === "charts" ? (
          <ChartsOverviewSkeleton />
        ) : activeTab === "overview" ? (
          <DashboardOverviewSkeleton />
        ) : (
          <CrudPageSkeleton
            variant={activeTab === "invoices" ? "invoice-grid" : "table"}
            withPeriodNavigator={activeTab === "incomes" || activeTab === "fixed"}
          />
        )}
      </div>
    );
  }

  function renderPeriodNavigator() {
    const period = data.advice?.periodo;
    const month = period && financialPeriodMonth(period.inicio);
    if (!period || !month) return null;

    const isCurrentPeriod = month === currentFinancialPeriodMonth(period.diaInicio);
    function movePeriod(offset: number) {
      const next = month && shiftFinancialPeriodMonth(month, offset);
      if (next) setViewedPeriod(next);
    }

    function togglePin() {
      if (!userId || !month) return;
      const next = pinnedPeriod ? null : month;
      if (!writePinnedFinancialPeriod(userId, next)) {
        notify({
          title: "Não foi possível salvar a preferência do período",
          description: "Verifique se o navegador permite guardar dados deste site.",
          type: "error",
        });
        return;
      }
      setPinnedPeriod(next);
    }

    return (
      <FinancialPeriodNavigator
        isCurrentPeriod={isCurrentPeriod}
        loading={adviceLoading}
        onNext={() => movePeriod(1)}
        onPrevious={() => movePeriod(-1)}
        onReset={() => setViewedPeriod(null)}
        onTogglePin={userId ? togglePin : undefined}
        periodLabel={`${period.rotulo} · ${month.slice(0, 4)}`}
        pinned={pinnedPeriod !== null}
      />
    );
  }

  return (
    <div className={styles.page}>
      <>
      {activeTab === "overview" || activeTab === "incomes" || activeTab === "fixed"
        ? renderPeriodNavigator()
        : null}

      {activeTab === "overview" && totals && surface === "dashboard" ? (
        <section className={dashboardStyles.topRow}>
          <PatrimonyOverviewHeader
            actions={(slide) => (
              <Button
                className={dashboardStyles.balanceActionPrimary}
                onClick={() =>
                  navigate(slide === "reserve" ? "/patrimony" : "/patrimony?view=investments")
                }
                type="button"
                variant="primary"
              >
                <Settings2 size={16} />
                {slide === "reserve" ? "Gerenciar reserva" : "Gerenciar investimentos"}
              </Button>
            )}
            investmentsAmount={totals.outrosInvestimentos ?? 0}
            onViewChange={setPatrimonyView}
            reserveAmount={periodReserveAmount}
            reserveTarget={reserveTargetProgress}
            view={patrimonyView}
          />
          {renderMetricCards({
            hideScoreOnMobile: true,
          })}
        </section>
      ) : null}

      {activeTab === "overview" && surface === "dashboard" ? (
        <div className="hidden md:block">
          <OverviewTab
            advice={data.advice}
            cards={data.cards}
            categories={data.categories}
            debts={data.debts}
            fixedExpenses={data.fixedExpenses}
            installments={data.installments}
            invoices={data.invoices}
            onPatrimonyViewChange={setPatrimonyView}
            patrimonyView={patrimonyView}
            reserveMovements={data.reserveMovements}
            transactions={data.transactions}
          />
        </div>
      ) : null}

      {activeTab === "overview" && surface === "charts" ? (
        <OverviewTab
          advice={data.advice}
          cards={data.cards}
          categories={data.categories}
          debts={data.debts}
          fixedExpenses={data.fixedExpenses}
          installments={data.installments}
          invoices={data.invoices}
          onPatrimonyViewChange={setPatrimonyView}
          patrimonyView={patrimonyView}
          reserveMovements={data.reserveMovements}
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
            sort={cardsPagination.sort}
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
            allocations={data.advice?.alocacoesCategorias ?? []}
            categories={categoriesPagination.pageItems}
            collectionLinks={collectionLinks.categories}
            onEdit={(item) => edit("categories", asRecord(item))}
            onDelete={(id) => remove("categories", id)}
            sort={categoriesPagination.sort}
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
                  <option value="NENHUMA">Isolada</option>
                  <option value="SEMANAL">Semanal</option>
                  <option value="QUINZENAL">Quinzenal</option>
                  <option value="MENSAL">Mensal</option>
                  <option value="ANUAL">Anual</option>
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
          <IncomesTotalBar periodLabel={incomesPeriodSummary.periodLabel} total={incomesPeriodSummary.total} />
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
            sort={incomesPagination.sort}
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
                  <option value="SAIDA">Saída</option>
                  <option value="ENTRADA">Entrada</option>
                </StyledSelect>
              </Field>
              <Field label="Categoria">
                <CategoryMultiSelect categories={data.categories} onChange={(categoryId) => updateDraftFilters("transactions", { categoryId })} value={transactionsFilter.categoryId} />
              </Field>
              <Field label="Mês">
                <MonthInput
                  onChange={(event) => updateDraftFilters("transactions", { month: event.target.value })}
                  value={transactionsFilter.month}
                />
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
          <TransactionsOverview transactions={transactionsSource} />
          <TransactionsTable
            collectionLinks={collectionLinks.transactions}
            transactions={transactionsPagination.pageItems}
            onEdit={(item) => edit("transactions", asRecord(item))}
            onDelete={(id) => remove("transactions", id)}
            sort={transactionsPagination.sort}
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
            onPaymentChange={setDebtPayment}
            paymentPeriod={getFinancialPeriodPaymentKey(data.advice?.periodo)}
            sort={debtsPagination.sort}
          />
        </CrudPanel>
      ) : null}

      {activeTab === "installments" ? (
          <CrudPanel
          canCreate={canCreateResource("installments")}
          extraFilters={
            <>
              <Field label="Método">
                <StyledSelect
                  onChange={(event) => {
                    const type = event.target.value;
                    updateDraftFilters("installments", {
                      type,
                      ...(type !== "CARTAO" ? { cardId: "" } : {}),
                    });
                  }}
                  value={installmentsFilter.type}
                >
                  <option value="">Todos</option>
                  <option value="DINHEIRO">Dinheiro</option>
                  <option value="CARTAO">Cartão</option>
                </StyledSelect>
              </Field>
              {installmentFilterShowCard(installmentsFilter.type) ? (
                <Field label="Cartão">
                  <CardSelect
                    cards={data.cards}
                    onChange={(cardId) => updateDraftFilters("installments", { cardId })}
                    value={installmentsFilter.cardId}
                  />
                </Field>
              ) : null}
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
          <InstallmentsOverview installments={installmentsSource} />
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
            onInvoicePaymentChange={setInvoicePaymentById}
            onEdit={(item) => edit("installments", asRecord(item))}
            onDelete={(id) => remove("installments", id)}
            sort={installmentsPagination.sort}
          />
        </CrudPanel>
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
          title="Gastos fixos"
        >
          <FixedExpensesOverview expenses={fixedSource} periodAmounts={fixedPeriodAmountById} />
          <FixedExpensesTable
            collectionLinks={collectionLinks.fixed}
            expenses={fixedPagination.pageItems}
            markPaymentAvailable={fixedPaymentAvailable}
            onEdit={(item) => edit("fixed", asRecord(item))}
            onDelete={(id) => remove("fixed", id)}
            onPaymentChange={setFixedExpensePayment}
            paymentPeriod={fixedPaymentPeriod}
            periodAmounts={fixedPeriodAmountById}
            periodRange={periodRange}
            summary={fixedExpensesSummary}
            sort={fixedPagination.sort}
          />
        </CrudPanel>
      ) : null}

      {activeTab === "invoices" ? (
        <CrudPanel
          canCreate={canCreateResource("invoices")}
          description={null}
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
          title="Faturas"
        >
          <InvoiceTimeline
            cardLinks={collectionLinks.cards}
            collectionLinks={collectionLinks.invoices}
            installmentLinks={collectionLinks.installments}
            installments={data.installments}
            transactionLinks={collectionLinks.transactions}
            transactions={data.transactions}
            highlightedInvoiceId={highlightedInvoiceId}
            invoices={invoicesPagination.pageItems}
            monthInvoiceCount={timelineInvoices.length}
            monthLabel={monthFormatter.format(invoiceMonth)}
            onDelete={(id) => remove("invoices", id)}
            onEdit={(item) => edit("invoices", asRecord(item))}
            onEditCard={(card) => edit("cards", asRecord(card))}
            onEditInstallment={(item) => edit("installments", asRecord(item))}
            onEditTransaction={(item) => edit("transactions", asRecord(item))}
            onPaymentChange={setInvoicePaymentStatus}
            onNextMonth={() => shiftInvoiceMonth(1)}
            onPreviousMonth={() => shiftInvoiceMonth(-1)}
            onRecalculate={async () => {
              const toastId = "recalculate-invoices";
              setRecalculatingInvoices(true);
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
              } finally {
                setRecalculatingInvoices(false);
              }
            }}
            recalculating={recalculatingInvoices}
            totalAmount={timelineInvoices.reduce(
              (sum, invoice) => sum + (invoice.valorRealManual ? invoice.valorReal : invoice.valorEsperado ?? invoice.valorReal),
              0
            )}
          />
        </CrudPanel>
      ) : null}
      </>

      {shouldShowFormScreen && activeFormResource ? (
        <FormScreen
          description={formCopy[activeFormResource].description}
          onBack={closeForm}
          sheetMobile
          title={
            editing?.resource === activeFormResource
              ? formCopy[activeFormResource].edit
              : formCopy[activeFormResource].create
          }
        >
          {renderForm(activeFormResource)}
        </FormScreen>
      ) : null}
    </div>
  );
}

function RecurrenceTag({ income }: { income: Income }) {
  return (
    <span className={income.recorrente ? styles.recurrenceTag : styles.singleTag}>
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
        recorrente: true,
        recurrenceLabel: expense.recurrenceLabel,
        tipoRecorrencia: expense.tipoRecorrencia ?? "MENSAL",
        diaRecorrencia: expense.diaRecorrencia ?? expense.diaVencimento,
        mesRecorrencia: expense.mesRecorrencia,
        data: expense.dataInicio,
        dataFim: expense.dataFim,
      })}
    </span>
  );
}


function CardsTable({
  cards,
  collectionLinks,
  onEdit,
  onDelete,
  sort,
}: {
  cards: Card[];
  collectionLinks: Record<string, Link>;
  onEdit: (item: Card) => void;
  onDelete: (id: string) => void;
  sort?: TableSortBinding;
}) {
  if (!cards.length) return <EmptyTableState />;
  const totalLimit = cards.reduce((sum, card) => sum + card.limite, 0);
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <ColumnHead kind="card" sort={sort} sortKey="card" />
          <ColumnHead kind="money" label="Limite" sort={sort} sortKey="money" />
          <ColumnHead kind="dueDay" label="Fechamento" sort={sort} sortKey="closing" />
          <ColumnHead kind="dueDay" sort={sort} sortKey="dueDay" />
          <ColumnHead kind="actions" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {cards.map((card) => (
          <TableRow key={card.id}>
            <TextCell>
              <CardTag color={card.cor} name={card.nome} />
            </TextCell>
            <MoneyCell value={card.limite} />
            <DueDayCell day={card.diaFechamento} />
            <DueDayCell day={card.diaVencimento} />
            <ActionsCell
              onDelete={
                itemAllowsDelete("cards", asRecord(card), collectionLinks) ? () => onDelete(card.id) : undefined
              }
              onEdit={itemAllowsUpdate("cards", asRecord(card), collectionLinks) ? () => onEdit(card) : undefined}
            />
          </TableRow>
        ))}
      </TableBody>
      <TableMoneyFooter
        countLabel={`${cards.length} ${cards.length === 1 ? "cartão" : "cartões"}`}
        labelColSpan={1}
        total={totalLimit}
        trailingColSpan={3}
      />
    </Table>
  );
}

function CategoriesTable({
  categories,
  allocations,
  collectionLinks,
  onEdit,
  onDelete,
  sort,
}: {
  categories: Category[];
  allocations: CategoryAllocation[];
  collectionLinks: Record<string, Link>;
  onEdit: (item: Category) => void;
  onDelete: (id: string) => void;
  sort?: TableSortBinding;
}) {
  if (!categories.length) return <EmptyTableState />;
  const totalMeta = categories.reduce((sum, category) => sum + (category.limiteMaximo ?? 0), 0);
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <ColumnHead kind="category" sort={sort} sortKey="category" />
          <ColumnHead kind="money" label="Meta" sort={sort} sortKey="target" />
          <ColumnHead icon={columnIcons.remaining} kind="money" label="Restante" sort={sort} sortKey="remaining" />
          <ColumnHead kind="money" label="Diário" sort={sort} sortKey="daily" />
          <ColumnHead kind="actions" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {categories.map((category) => {
          const allocation = allocations.find((item) => item.id === category.id);
          const CategoryIcon = getCategoryIcon(category.icone);
          return (
            <TableRow key={category.id}>
              <TextCell>
                <CategoryTag color={category.cor} icon={CategoryIcon} name={category.nome} />
              </TextCell>
              <TextCell>
                {category.limiteMaximo != null && category.limiteMaximo > 0
                  ? formatCurrency(category.limiteMaximo)
                  : "—"}
              </TextCell>
              {allocation?.restante == null ? (
                <TextCell className="text-muted-foreground">-</TextCell>
              ) : (
                <MoneyCell value={allocation.restante} />
              )}
              {allocation?.limiteDiario == null ? (
                <TextCell className="text-muted-foreground">-</TextCell>
              ) : (
                <MoneyCell value={allocation.limiteDiario} />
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
      <TableMoneyFooter
        countLabel={`${categories.length} ${categories.length === 1 ? "categoria" : "categorias"}`}
        labelColSpan={1}
        total={totalMeta}
        trailingColSpan={3}
      />
    </Table>
  );
}

function incomeSubtitle(income: Income) {
  const notes = income.observacoes?.trim();
  if (notes) return notes;
  return income.recorrente ? "Recorrente" : "Isolada";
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
      <DescriptionCell subtitle={incomeSubtitle(income)} title={income.descricao} />
      <MoneyCell tone="positive" value={income.valor} />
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
              {income.descricao}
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

function IncomesTotalBar({ periodLabel, total }: { periodLabel: string; total: number }) {
  return (
    <div className={styles.incomesMonthTotal}>
      <span className={styles.incomesMonthTotalLabel}>Total a receber no período {periodLabel}</span>
      <strong className={cn(styles.incomesMonthTotalValue, "amount-positive")}>{formatCurrency(total)}</strong>
    </div>
  );
}

function IncomesTable({
  incomes,
  collectionLinks,
  emptyMessage,
  onEdit,
  onDelete,
  sort,
}: {
  incomes: Income[];
  collectionLinks: Record<string, Link>;
  emptyMessage?: string;
  onEdit: (item: Income) => void;
  onDelete: (id: string) => void;
  sort?: TableSortBinding;
}) {
  if (!incomes.length) return <EmptyTableState message={emptyMessage} />;
  const total = incomes.reduce(
    (sum, income) =>
      sum + (incomeIsInstallmentPlan(income) ? incomeInstallmentPlanTotal(income) : income.valor),
    0
  );
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <ColumnHead kind="description" sort={sort} sortKey="description" />
          <ColumnHead kind="money" sort={sort} sortKey="money" />
          <ColumnHead kind="recurrence" sort={sort} sortKey="recurrence" />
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
      <TableMoneyFooter
        countLabel={`${incomes.length} ${incomes.length === 1 ? "entrada" : "entradas"}`}
        labelColSpan={1}
        tone="positive"
        total={total}
        trailingColSpan={2}
      />
    </Table>
  );
}

function TransactionsTable({
  transactions,
  collectionLinks,
  compact,
  onEdit,
  onDelete,
  sort,
}: {
  transactions: Transaction[];
  collectionLinks?: Record<string, Link>;
  compact?: boolean;
  onEdit: (item: Transaction) => void;
  onDelete?: (id: string) => void;
  sort?: TableSortBinding;
}) {
  if (!transactions.length) return <EmptyTableState />;
  const total = transactions.reduce((sum, transaction) => {
    const amount = Math.abs(transaction.valor);
    return sum + (transaction.tipo === "ENTRADA" ? amount : -amount);
  }, 0);
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <ColumnHead kind="description" sort={sort} sortKey="description" />
          <ColumnHead kind="category" />
          <ColumnHead kind="date" sort={sort} sortKey="date" />
          <ColumnHead kind="money" sort={sort} sortKey="money" />
          <ColumnHead kind="actions" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {transactions.map((transaction) => (
          <TableRow key={transaction.id}>
            <DescriptionCell
              subtitle={
                transaction.cartao ? (
                  <CardTag color={transaction.cartao.cor} name={transaction.cartao.nome} />
                ) : (
                  transaction.tipo === "ENTRADA" ? "Entrada" : "Conta"
                )
              }
              title={transaction.descricao}
            />
            <TextCell>
              {transaction.categoria ? (
                <CategoryTag
                  color={transaction.categoria.cor}
                  icon={getCategoryIcon(transaction.categoria?.icone)}
                  name={transaction.categoria.nome}
                />
              ) : (
                "-"
              )}
            </TextCell>
            <DateCell value={transaction.data} />
            <MoneyCell
              tone={transaction.tipo === "ENTRADA" ? "positive" : "negative"}
              value={transaction.valor}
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
      <TableMoneyFooter
        countLabel={`${transactions.length} ${transactions.length === 1 ? "movimentação" : "movimentações"}`}
        labelColSpan={3}
        tone={total >= 0 ? "positive" : "negative"}
        total={Math.abs(total)}
        trailingColSpan={1}
      />
    </Table>
  );
}

function fixedExpenseEffectiveAmount(expense: FixedExpense) {
  const upperMargin = Math.abs(expense.margemVariacao);
  return expense.valor * (1 + upperMargin / 100);
}

function FixedExpensesTotalBar({
  count,
  periodLabel,
  total,
}: {
  count: number;
  periodLabel?: string;
  total: number;
}) {
  const periodSuffix = periodLabel ? ` no período ${periodLabel}` : "";
  return (
    <div className={styles.fixedExpensesTotal}>
      <span className={styles.fixedExpensesTotalLabel}>
        Valor máximo{periodSuffix}
        {count ? ` · ${count} ${count === 1 ? "gasto" : "gastos"}` : ""}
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
  paymentPeriod,
  periodAmounts,
  periodRange,
  summary,
  sort,
}: {
  expenses: FixedExpense[];
  collectionLinks: Record<string, Link>;
  markPaymentAvailable: boolean;
  onEdit: (item: FixedExpense) => void;
  onDelete: (id: string) => void;
  onPaymentChange: (item: FixedExpense, isPaid: boolean) => void;
  paymentPeriod: { mes: number; ano: number };
  periodAmounts?: Map<string, number>;
  periodRange?: { start: Date; end: Date } | null;
  summary?: { count: number; total: number; periodLabel?: string };
  sort?: TableSortBinding;
}) {
  const total = summary?.total ?? expenses.reduce((sum, expense) => sum + fixedExpenseEffectiveAmount(expense), 0);
  const count = summary?.count ?? expenses.length;

  function amountForExpense(expense: FixedExpense) {
    if (periodAmounts?.has(expense.id)) {
      return periodAmounts.get(expense.id) ?? 0;
    }
    if (periodRange) {
      return fixedExpenseMaxAmountForPeriod(expense, periodRange);
    }
    return fixedExpenseEffectiveAmount(expense);
  }

  if (!count && !summary) {
    return (
      <>
        <EmptyTableState />
        <FixedExpensesTotalBar count={0} total={total} />
      </>
    );
  }

  if (!expenses.length) {
    return (
      <>
        <EmptyTableState />
        <FixedExpensesTotalBar count={count} periodLabel={summary?.periodLabel} total={total} />
      </>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <ColumnHead icon={columnIcons.expense} kind="description" label="Gasto" sort={sort} sortKey="description" />
          <ColumnHead kind="category" sort={sort} sortKey="category" />
          <ColumnHead icon={columnIcons.forecast} kind="money" label="Valor máximo" sort={sort} sortKey="money" />
          <ColumnHead kind="recurrence" sort={sort} sortKey="recurrence" />
          <ColumnHead kind="status" label="Status" sort={sort} sortKey="status" />
          <ColumnHead kind="actions" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {expenses.map((expense) => {
          const isPaid = Boolean(
            expense.pagamentos?.find(
              (payment) => payment.mes === paymentPeriod.mes && payment.ano === paymentPeriod.ano
            )?.pago
          );
          const periodMax = amountForExpense(expense);
          const unitMax = fixedExpenseEffectiveAmount(expense);
          const occurrenceCount = unitMax > 0 ? Math.round(periodMax / unitMax) : 0;

          return (
            <TableRow key={expense.id}>
              <DescriptionCell subtitle={expense.ativo ? "Ativa" : "Inativa"} title={expense.descricao} />
              <TextCell>
                <CategoryTag
                  color={expense.categoria.cor}
                  icon={getCategoryIcon(expense.categoria?.icone)}
                  name={expense.categoria.nome}
                />
              </TextCell>
              <MoneyCell
                subtitle={
                  occurrenceCount > 1
                    ? `${occurrenceCount}× no período · margem +${Math.abs(expense.margemVariacao)}%`
                    : `margem +${Math.abs(expense.margemVariacao)}%`
                }
                tone="negative"
                value={periodMax}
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
      <TableMoneyFooter
        countLabel={
          summary?.periodLabel
            ? `Valor máximo · ${count} ${count === 1 ? "gasto" : "gastos"} no período ${summary.periodLabel}`
            : `Valor máximo · ${count} ${count === 1 ? "gasto" : "gastos"}`
        }
        labelColSpan={2}
        tone="negative"
        total={total}
        trailingColSpan={3}
      />
    </Table>
  );
}


function DebtsTable({
  debts,
  collectionLinks,
  onEdit,
  onDelete,
  onPaymentChange,
  paymentPeriod,
  sort,
}: {
  debts: Debt[];
  collectionLinks: Record<string, Link>;
  onEdit: (item: Debt) => void;
  onDelete: (id: string) => void;
  onPaymentChange?: (debt: Debt, isPaid: boolean) => void;
  paymentPeriod?: { mes: number; ano: number };
  sort?: TableSortBinding;
}) {
  if (!debts.length) return <EmptyTableState />;
  const total = debts.reduce((sum, debt) => sum + debt.valor, 0);
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <ColumnHead icon={columnIcons.debt} kind="description" label="Dívida" sort={sort} sortKey="description" />
          <ColumnHead kind="category" sort={sort} sortKey="category" />
          <ColumnHead kind="date" label="Quando" sort={sort} sortKey="date" />
          <ColumnHead kind="status" sort={sort} sortKey="status" />
          <ColumnHead kind="actions" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {debts.map((debt) => (
          <TableRow key={debt.id}>
            <DescriptionCell subtitle={formatCurrency(debt.valor)} title={debt.descricao} />
            <TextCell>
              {debt.categoria ? (
                <CategoryTag
                  color={debt.categoria.cor}
                  icon={getCategoryIcon(debt.categoria?.icone)}
                  name={debt.categoria.nome}
                />
              ) : (
                "-"
              )}
            </TextCell>
            {debt.recorrente ? (
              <TextCell className="text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="size-3.5 shrink-0 text-muted-foreground/80" />
                  Todo dia {debt.diaVencimento ?? new Date(debt.data).getDate()}
                </span>
              </TextCell>
            ) : (
              <DateCell value={debt.data} />
            )}
            {debt.recorrente && onPaymentChange && paymentPeriod ? (
              <TableCell>
                <PaymentStatusSelect
                  isPaid={Boolean(
                    debt.pagamentos?.find(
                      (payment) =>
                        payment.mes === paymentPeriod.mes && payment.ano === paymentPeriod.ano
                    )?.pago
                  )}
                  onChange={(nextIsPaid) => onPaymentChange(debt, nextIsPaid)}
                />
              </TableCell>
            ) : (
              <StatusCell label={debt.pago ? "Paga" : "Pendente"} tone={debtStatusTone(debt.pago)} />
            )}
            <ActionsCell
              onDelete={
                itemAllowsDelete("debts", asRecord(debt), collectionLinks) ? () => onDelete(debt.id) : undefined
              }
              onEdit={itemAllowsUpdate("debts", asRecord(debt), collectionLinks) ? () => onEdit(debt) : undefined}
            />
          </TableRow>
        ))}
      </TableBody>
      <TableMoneyFooter
        countLabel={`${debts.length} ${debts.length === 1 ? "dívida" : "dívidas"}`}
        labelColSpan={2}
        tone="negative"
        total={total}
        trailingColSpan={2}
      />
    </Table>
  );
}
