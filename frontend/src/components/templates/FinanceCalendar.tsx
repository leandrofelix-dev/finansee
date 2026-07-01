import { fetchResource, linkWithQuery } from "@/lib/hateoas-helpers";
import { useApiDiscovery } from "@/context/ApiDiscoveryContext";
import { useCallback, useEffect, useMemo, useState, type ComponentType } from "react";
import {
  ArrowDownLeft,
  BadgeDollarSign,
  BrushCleaning,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Receipt,
  ShoppingBag,
  WalletCards,
} from "lucide-react";
import { Button, IconButton } from "@/components/atoms/Button";
import { CalendarPageSkeleton } from "@/components/moleculas/PageSkeletons";
import { CardTag, CategoryTag } from "@/components/moleculas/TableColumns";
import { getCategoryIcon } from "@/lib/category-icons";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/atoms/dialog";
import { formatCurrency } from "@/lib/format";
import type { CalendarDaySummary, CalendarDayItem, CalendarMonthData } from "@/lib/calendar-types";
import {
  isDateInFinancialPeriod,
  isFinancialPeriodEndCell,
  isFinancialPeriodStartCell,
  toDateKey,
} from "@/lib/calendar-types";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/moleculas/PageHeader";
import styles from "./FinanceCalendar.module.css";

const WEEKDAYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sab"];

const monthFormatter = new Intl.DateTimeFormat("pt-BR", {
  month: "long",
  year: "numeric",
});

const dayFormatter = new Intl.DateTimeFormat("pt-BR", {
  weekday: "long",
  day: "2-digit",
  month: "long",
  year: "numeric",
});

function truncateLabel(label: string, max = 16) {
  return label.length > max ? `${label.slice(0, max - 1)}…` : label;
}

const MAX_CELL_ITEMS = 3;

type CalendarFilterId =
  | "income"
  | "fixed_expense"
  | "invoice"
  | "installment"
  | "misc_expense";

const CALENDAR_FILTERS: Array<{
  id: CalendarFilterId;
  label: string;
  icon: ComponentType<{ size?: number; className?: string }>;
}> = [
  { id: "income", label: "Entradas", icon: BadgeDollarSign },
  { id: "fixed_expense", label: "Gastos fixos", icon: WalletCards },
  { id: "invoice", label: "Faturas", icon: CreditCard },
  { id: "installment", label: "Parcelamentos", icon: ShoppingBag },
  { id: "misc_expense", label: "Gastos avulsos", icon: Receipt },
];

function isExpenseType(type: CalendarDayItem["type"]) {
  return type !== "income";
}

function matchesCalendarFilter(item: CalendarDayItem, activeFilters: Set<CalendarFilterId>) {
  if (activeFilters.size === 0) return true;

  if (item.type === "income") return activeFilters.has("income");
  if (item.type === "fixed_expense") return activeFilters.has("fixed_expense");
  if (item.type === "invoice") return activeFilters.has("invoice");
  if (item.type === "installment") return activeFilters.has("installment");
  if (item.type === "misc_expense") return activeFilters.has("misc_expense");

  return false;
}

type MonthCell = {
  dateKey: string;
  day: number;
  inMonth: boolean;
  isToday: boolean;
  inFinancialPeriod: boolean;
};

function filterCalendarDay(day: CalendarDaySummary, activeFilters: Set<CalendarFilterId>) {
  const items = day.items.filter((item) => matchesCalendarFilter(item, activeFilters));
  const income = items
    .filter((item) => !isExpenseType(item.type))
    .reduce((sum, item) => sum + item.amount, 0);
  const expense = items
    .filter((item) => isExpenseType(item.type))
    .reduce((sum, item) => sum + item.amount, 0);

  return {
    ...day,
    items,
    income,
    expense,
    balance: income - expense,
  };
}

function sumCalendarTotals(days: CalendarDaySummary[]) {
  return days.reduce(
    (acc, day) => ({
      income: acc.income + day.income,
      expense: acc.expense + day.expense,
      balance: acc.balance + day.balance,
    }),
    { income: 0, expense: 0, balance: 0 }
  );
}

function filterCalendarData(data: CalendarMonthData, activeFilters: Set<CalendarFilterId>): CalendarMonthData {
  const filterDay = (day: CalendarDaySummary) => filterCalendarDay(day, activeFilters);

  const days = data.days.map(filterDay).filter((day) => day.items.length > 0);
  const periodDays = data.periodDays.map(filterDay).filter((day) => day.items.length > 0);

  return {
    ...data,
    days,
    periodDays,
    totals: sumCalendarTotals(days),
    periodTotals: sumCalendarTotals(periodDays),
  };
}

function compactCurrency(value: number) {
  if (value >= 1000) {
    return formatCurrency(value).replace(/\s/g, "");
  }
  return formatCurrency(value);
}

function buildMonthGrid(
  year: number,
  month: number,
  today: Date,
  financialPeriod: CalendarMonthData["financialPeriod"] | null
): MonthCell[] {
  const firstWeekday = new Date(year, month - 1, 1).getDay();
  const daysInMonth = new Date(year, month, 0).getDate();
  const daysInPrevMonth = new Date(year, month - 1, 0).getDate();
  const cells: MonthCell[] = [];
  const todayKey = toDateKey(today.getFullYear(), today.getMonth() + 1, today.getDate());

  function pushCell(dateKey: string, day: number, inMonth: boolean) {
    cells.push({
      dateKey,
      day,
      inMonth,
      isToday: dateKey === todayKey,
      inFinancialPeriod: financialPeriod ? isDateInFinancialPeriod(dateKey, financialPeriod) : false,
    });
  }

  for (let index = 0; index < firstWeekday; index++) {
    const day = daysInPrevMonth - firstWeekday + index + 1;
    const prevMonth = month === 1 ? 12 : month - 1;
    const prevYear = month === 1 ? year - 1 : year;
    pushCell(toDateKey(prevYear, prevMonth, day), day, false);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    pushCell(toDateKey(year, month, day), day, true);
  }

  while (cells.length % 7 !== 0) {
    const nextDay = cells.length - firstWeekday - daysInMonth + 1;
    const nextMonth = month === 12 ? 1 : month + 1;
    const nextYear = month === 12 ? year + 1 : year;
    pushCell(toDateKey(nextYear, nextMonth, nextDay), nextDay, false);
  }

  return cells;
}

const ITEM_TYPE_ICONS: Record<
  CalendarDayItem["type"],
  ComponentType<{ size?: number; className?: string }>
> = {
  income: ArrowDownLeft,
  fixed_expense: WalletCards,
  invoice: CreditCard,
  installment: ShoppingBag,
  misc_expense: Receipt,
};

function itemTypeLabel(type: CalendarDayItem["type"]) {
  if (type === "income") return "Entrada";
  if (type === "fixed_expense") return "Gasto fixo";
  if (type === "installment") return "Parcelamento";
  if (type === "misc_expense") return "Gasto avulso";
  if (type === "invoice") return "Fatura";
  return "Gasto";
}

function ItemLabel({
  label,
  compact = false,
  type,
}: {
  label: string;
  compact?: boolean;
  type: CalendarDayItem["type"];
}) {
  const Icon = ITEM_TYPE_ICONS[type];

  return (
    <span className={styles.itemLabel}>
      <Icon aria-hidden className={styles.itemTypeIcon} size={compact ? 11 : 14} />
      <span className={styles.cellItemLabel}>{compact ? truncateLabel(label) : label}</span>
    </span>
  );
}

function ItemAmount({
  amount,
  expense,
  className,
  compact = false,
}: {
  amount: number;
  expense: boolean;
  className?: string;
  compact?: boolean;
}) {
  const formatted = compact ? compactCurrency(amount) : formatCurrency(amount);

  return (
    <span className={cn(styles.itemAmount, className)}>
      {expense ? "-" : "+"}
      {formatted}
    </span>
  );
}

export function FinanceCalendar() {
  const { links } = useApiDiscovery();
  const [today] = useState(() => new Date());
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [year, setYear] = useState(today.getFullYear());
  const [data, setData] = useState<CalendarMonthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [activeFilters, setActiveFilters] = useState<Set<CalendarFilterId>>(() => new Set());

  const loadMonth = useCallback(async (nextYear: number, nextMonth: number) => {
    const calendarLink = links?.calendar;
    if (!calendarLink?.href) {
      setData(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const response = await fetchResource<CalendarMonthData>(
        linkWithQuery(calendarLink, { year: nextYear, month: nextMonth })
      );
      setData(response?.data ?? null);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [links]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadMonth(year, month);
  }, [loadMonth, month, year]);

  const filteredData = useMemo(
    () => (data ? filterCalendarData(data, activeFilters) : null),
    [activeFilters, data]
  );

  const daysByDate = useMemo(() => {
    const map = new Map<string, CalendarDaySummary>();
    for (const day of filteredData?.days ?? []) {
      map.set(day.date, day);
    }
    for (const day of filteredData?.periodDays ?? []) {
      if (!map.has(day.date)) {
        map.set(day.date, day);
      }
    }
    return map;
  }, [filteredData]);

  const selectedDay = selectedDayKey ? daysByDate.get(selectedDayKey) ?? null : null;

  useEffect(() => {
    if (selectedDayKey && !daysByDate.has(selectedDayKey)) {
      setDetailOpen(false);
      setSelectedDayKey(null);
    }
  }, [daysByDate, selectedDayKey]);

  const monthCells = useMemo(
    () => buildMonthGrid(year, month, today, filteredData?.financialPeriod ?? null),
    [filteredData?.financialPeriod, month, today, year]
  );
  const visibleMonth = useMemo(() => new Date(year, month - 1, 1), [month, year]);

  function goToPreviousMonth() {
    if (month === 1) {
      setMonth(12);
      setYear((current) => current - 1);
      return;
    }
    setMonth((current) => current - 1);
  }

  function goToNextMonth() {
    if (month === 12) {
      setMonth(1);
      setYear((current) => current + 1);
      return;
    }
    setMonth((current) => current + 1);
  }

  function toggleFilter(filterId: CalendarFilterId) {
    setActiveFilters((current) => {
      const next = new Set(current);
      if (next.has(filterId)) {
        next.delete(filterId);
      } else {
        next.add(filterId);
      }
      return next;
    });
  }

  function clearFilters() {
    setActiveFilters(new Set());
  }

  function openDay(dateKey: string) {
    setSelectedDayKey(dateKey);
    setDetailOpen(true);
  }

  if (loading) {
    return (
      <div className={styles.page}>
        <CalendarPageSkeleton />
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <PageHeader
        actions={
          <div className="flex items-center gap-2">
            <Button aria-label="Mês anterior" onClick={goToPreviousMonth} type="button" variant="secondary">
              <ChevronLeft size={18} />
            </Button>
            <span className="min-w-36 text-center text-sm font-semibold capitalize">
              {monthFormatter.format(visibleMonth)}
            </span>
            <Button aria-label="Próximo mês" onClick={goToNextMonth} type="button" variant="secondary">
              <ChevronRight size={18} />
            </Button>
          </div>
        }
        eyebrow="Visão temporal"
        title="Calendário financeiro"
      />

      {filteredData ? (
        <section className={styles.summary}>
          <p className={styles.summaryPeriod}>
            <CalendarRange aria-hidden className={styles.summaryPeriodIcon} size={14} />
            <span>
              Período financeiro atual: <strong>{filteredData.financialPeriod.label}</strong>
            </span>
          </p>
          <div className={styles.summaryCards}>
            <div className={styles.summaryCard}>
              <div className={styles.summaryLabel}>Entradas</div>
              <div className={cn(styles.summaryValue, "amount-positive")}>
                {formatCurrency(filteredData.periodTotals.income)}
              </div>
            </div>
            <div className={styles.summaryCard}>
              <div className={styles.summaryLabel}>Saídas</div>
              <div className={cn(styles.summaryValue, "amount-negative")}>
                {formatCurrency(filteredData.periodTotals.expense)}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      <section className={styles.filters}>
        <div className={styles.filtersLabel}>Filtrar por</div>
        <div className={styles.filterList}>
          {CALENDAR_FILTERS.map((filter) => {
            const isActive = activeFilters.has(filter.id);
            const Icon = filter.icon;
            return (
              <Button
                key={filter.id}
                aria-pressed={isActive}
                className={cn(
                  "h-8 gap-1.5 rounded-full px-3 text-[0.78rem] font-semibold",
                  isActive && styles.filterChipActive
                )}
                onClick={() => toggleFilter(filter.id)}
                size="sm"
                type="button"
                variant="secondary"
              >
                <Icon aria-hidden className="shrink-0" size={14} />
                {filter.label}
              </Button>
            );
          })}
          {activeFilters.size > 0 ? (
            <IconButton
              aria-label="Limpar filtros"
              label="Limpar filtros"
              onClick={clearFilters}
              type="button"
              variant="secondary"
            >
              <BrushCleaning size={15} />
            </IconButton>
          ) : null}
        </div>
      </section>

      <section className={styles.calendarCard}>
        <div className={styles.weekdays}>
          {WEEKDAYS.map((weekday) => (
            <div className={styles.weekday} key={weekday}>
              {weekday}
            </div>
          ))}
        </div>

        <div className={styles.grid}>
          {monthCells.map((cell) => {
                const summary = daysByDate.get(cell.dateKey);
                const hasActivity = Boolean(summary);
                const isSelected = selectedDayKey === cell.dateKey && detailOpen;

                const financialPeriod = data?.financialPeriod;
                const isPeriodStart = financialPeriod
                  ? isFinancialPeriodStartCell(cell.dateKey, financialPeriod)
                  : false;
                const isPeriodEnd = financialPeriod
                  ? isFinancialPeriodEndCell(cell.dateKey, financialPeriod)
                  : false;

                return (
                  <button
                    key={cell.dateKey}
                    className={cn(
                      styles.cell,
                      !cell.inMonth && styles.cellOutside,
                      financialPeriod &&
                        cell.inFinancialPeriod &&
                        styles.cellInFinancialPeriod,
                      financialPeriod &&
                        !cell.inFinancialPeriod &&
                        styles.cellOutsideFinancialPeriod,
                      cell.isToday && styles.cellToday,
                      hasActivity && styles.cellActive,
                      isSelected && styles.cellSelected
                    )}
                    disabled={!hasActivity}
                    onClick={() => openDay(cell.dateKey)}
                    type="button"
                  >
                    <div className={styles.cellHeader}>
                      <span className={styles.cellDay}>{cell.day}</span>
                      {isPeriodStart || isPeriodEnd ? (
                        <span className={styles.periodTags}>
                          {isPeriodStart ? (
                            <span className={styles.periodTag}>Início</span>
                          ) : null}
                          {isPeriodEnd ? (
                            <span className={cn(styles.periodTag, styles.periodTagEnd)}>Fim</span>
                          ) : null}
                        </span>
                      ) : null}
                    </div>
                    {summary ? (
                      <ul className={styles.cellItems}>
                        {summary.items.slice(0, MAX_CELL_ITEMS).map((item) => (
                          <li
                            className={cn(
                              styles.cellItem,
                              isExpenseType(item.type)
                                ? styles.cellItemExpense
                                : styles.cellItemIncome
                            )}
                            key={item.id}
                          >
                            <ItemLabel compact label={item.label} type={item.type} />
                            <ItemAmount amount={item.amount} compact expense={isExpenseType(item.type)} />
                          </li>
                        ))}
                        {summary.items.length > MAX_CELL_ITEMS ? (
                          <li className={styles.cellItemMore}>
                            +{summary.items.length - MAX_CELL_ITEMS} mais
                          </li>
                        ) : null}
                      </ul>
                    ) : null}
                  </button>
                );
              })}
        </div>
      </section>

      <Dialog
        onOpenChange={(open) => {
          setDetailOpen(open);
          if (!open) setSelectedDayKey(null);
        }}
        open={detailOpen}
      >
        <DialogContent className="flex max-h-[min(90vh,44rem)] w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-md">
          {selectedDay ? (
            <>
              <DialogHeader className="pr-14" variant="section">
                <DialogTitle className="capitalize">
                  {dayFormatter.format(new Date(`${selectedDay.date}T12:00:00`))}
                </DialogTitle>
                <DialogDescription>Detalhes das movimentações do dia.</DialogDescription>
              </DialogHeader>

              <DialogBody>
                <div className={styles.detailTotals}>
                  <div className={styles.detailTotalRow}>
                    <span>Entradas</span>
                    <span className="amount-positive">{formatCurrency(selectedDay.income)}</span>
                  </div>
                  <div className={styles.detailTotalRow}>
                    <span>Saídas</span>
                    <span className="amount-negative">{formatCurrency(selectedDay.expense)}</span>
                  </div>
                </div>

                <div className={styles.detailList}>
                  {selectedDay.items.map((item) => (
                    <article
                      className={cn(
                        styles.detailItem,
                        isExpenseType(item.type) ? styles.detailItemExpense : styles.detailItemIncome
                      )}
                      key={item.id}
                    >
                      <div className={styles.detailMain}>
                        <div className={styles.detailTitle}>
                          <ItemLabel label={item.label} type={item.type} />
                        </div>
                        <div className={styles.detailMeta}>
                          <span>{itemTypeLabel(item.type)}</span>
                          {item.category ? (
                            <CategoryTag
                              color={item.category.color}
                              icon={getCategoryIcon(item.category.icon)}
                              name={item.category.name}
                            />
                          ) : null}
                          {item.card ? (
                            <CardTag color={item.card.color} name={item.card.name} />
                          ) : null}
                        </div>
                      </div>
                      <ItemAmount
                        amount={item.amount}
                        className={styles.detailAmount}
                        expense={isExpenseType(item.type)}
                      />
                    </article>
                  ))}
                </div>
              </DialogBody>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
