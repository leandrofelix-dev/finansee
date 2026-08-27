import type { ReactNode } from "react";
import {
  Banknote,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
  CreditCard,
  Hash,
  ListChecks,
  Percent,
  ReceiptText,
  Repeat,
  Tag,
  Timer,
  TrendingDown,
  Type,
  WalletCards,
  Settings2,
  type LucideIcon,
} from "lucide-react";

import { TableCell, TableFooter, TableHead, TableRow } from "@/components/atoms/table";
import { AmountDisplay } from "@/components/moleculas/AmountDisplay";
import { formatCurrency, formatDate, formatDateTime, formatDueDay, formatMonthYear } from "@/lib/format";
import type { SortDirection, TableSortBinding } from "@/lib/table-sort";
import { resolveColorGradient, colorGradientStyle } from "@/lib/color-gradient";
import { cn } from "@/lib/utils";
import { TableActions } from "@/components/moleculas/TableActions";

export type ColumnKind =
  | "description"
  | "money"
  | "date"
  | "month"
  | "dueDay"
  | "status"
  | "category"
  | "card"
  | "recurrence"
  | "installment"
  | "percent"
  | "actions";

const columnMeta: Record<ColumnKind, { icon: LucideIcon; label: string }> = {
  description: { icon: Type, label: "Descrição" },
  money: { icon: Banknote, label: "Valor" },
  date: { icon: CalendarDays, label: "Data" },
  month: { icon: CalendarDays, label: "Mês" },
  dueDay: { icon: CalendarDays, label: "Vencimento" },
  status: { icon: CheckCircle2, label: "Status" },
  category: { icon: Tag, label: "Categoria" },
  card: { icon: CreditCard, label: "Cartão" },
  recurrence: { icon: Repeat, label: "Recorrência" },
  installment: { icon: Hash, label: "Parcela" },
  percent: { icon: Percent, label: "Meta" },
  actions: { icon: Settings2, label: "Ações" },
};

const columnIcons = {
  expense: ReceiptText,
  debt: ListChecks,
  closing: Timer,
  remaining: WalletCards,
  forecast: TrendingDown,
} as const;

type StatusTone = "success" | "warning" | "muted" | "danger";

const statusToneClass: Record<StatusTone, string> = {
  success: "badge-success",
  warning: "badge-warning",
  muted: "",
  danger: "badge-danger",
};

export function ColumnHeader({
  kind,
  icon,
  label,
  align = "left",
  sortDirection = null,
}: {
  kind: ColumnKind;
  icon?: LucideIcon;
  label?: string;
  align?: "left" | "right";
  sortDirection?: SortDirection | null;
}) {
  const meta = columnMeta[kind];
  const Icon = icon ?? meta.icon;
  const text = label ?? meta.label;
  const SortIcon =
    sortDirection === "asc" ? ChevronUp : sortDirection === "desc" ? ChevronDown : ChevronsUpDown;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground",
        align === "right" && "ml-auto"
      )}
    >
      <Icon className="size-3.5 shrink-0 text-[var(--finansee-gradient-start)]" strokeWidth={2.2} />
      {text}
      {sortDirection !== undefined ? (
        <SortIcon
          className={cn("size-3.5 shrink-0", sortDirection ? "text-[var(--finansee-gradient-start)]" : "text-muted-foreground/50")}
          strokeWidth={2.2}
        />
      ) : null}
    </span>
  );
}

export function ColumnHead({
  kind,
  icon,
  label,
  align = "left",
  className,
  sort,
  sortKey,
}: {
  kind: ColumnKind;
  icon?: LucideIcon;
  label?: string;
  align?: "left" | "right";
  className?: string;
  sort?: TableSortBinding;
  sortKey?: string;
}) {
  const resolvedAlign = kind === "actions" ? "left" : align;
  const sortable = Boolean(sort && sortKey);
  const sortDirection = sortable ? sort!.getDirection(sortKey!) : undefined;

  const header = (
    <ColumnHeader
      align={resolvedAlign}
      icon={icon}
      kind={kind}
      label={label}
      sortDirection={sortable ? sortDirection : undefined}
    />
  );

  return (
    <TableHead
      aria-sort={
        sortDirection === "asc" ? "ascending" : sortDirection === "desc" ? "descending" : sortable ? "none" : undefined
      }
      className={cn(
        kind === "actions" && "w-[1%] whitespace-nowrap",
        resolvedAlign === "right" && "text-right",
        className
      )}
    >
      {sortable ? (
        <button
          className={cn(
            "inline-flex w-full items-center rounded-sm transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
            resolvedAlign === "right" && "justify-end"
          )}
          onClick={() => sort!.toggle(sortKey!)}
          type="button"
        >
          {header}
        </button>
      ) : (
        header
      )}
    </TableHead>
  );
}

export function EmptyTableState({ message = "Nenhum registro ainda." }: { message?: string }) {
  return <div className="py-3 text-sm text-muted-foreground">{message}</div>;
}

/** Footer row with count label and a money total aligned to the money column. */
export function TableMoneyFooter({
  countLabel,
  total,
  labelColSpan = 1,
  trailingColSpan = 0,
  tone = "default",
}: {
  countLabel: string;
  total: number;
  labelColSpan?: number;
  trailingColSpan?: number;
  tone?: "default" | "positive" | "negative";
}) {
  return (
    <TableFooter>
      <TableRow>
        <TableCell className="font-semibold text-foreground" colSpan={labelColSpan}>
          Total · {countLabel}
        </TableCell>
        <TableCell
          className={cn(
            "text-base font-bold tabular-nums",
            tone === "positive" && "amount-positive",
            tone === "negative" && "amount-negative"
          )}
        >
          <AmountDisplay value={total} />
        </TableCell>
        {trailingColSpan > 0 ? <TableCell colSpan={trailingColSpan} /> : null}
      </TableRow>
    </TableFooter>
  );
}

export function DescriptionCell({
  title,
  subtitle,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  className?: string;
}) {
  return (
    <TableCell className={className}>
      <div className="font-medium text-foreground">{title}</div>
      {subtitle ? <div className="mt-0.5 text-xs text-muted-foreground">{subtitle}</div> : null}
    </TableCell>
  );
}

export function MoneyCell({
  value,
  subtitle,
  tone = "default",
  className,
}: {
  value: number;
  subtitle?: ReactNode;
  tone?: "default" | "positive" | "negative";
  className?: string;
}) {
  return (
    <TableCell
      className={cn(
        "font-medium tabular-nums",
        tone === "positive" && "amount-positive",
        tone === "negative" && "amount-negative",
        className
      )}
    >
      <AmountDisplay value={value} />
      {subtitle ? <div className="mt-0.5 text-xs font-normal text-muted-foreground">{subtitle}</div> : null}
    </TableCell>
  );
}

export function DateCell({
  value,
  format = "date",
  className,
}: {
  value?: string | Date | null;
  format?: "date" | "datetime";
  className?: string;
}) {
  const label = format === "datetime" && value ? formatDateTime(String(value)) : formatDate(value);

  return (
    <TableCell className={cn("text-muted-foreground", className)}>
      <span className="inline-flex items-center gap-1.5">
        <CalendarDays className="size-3.5 shrink-0 text-muted-foreground/80" />
        {label}
      </span>
    </TableCell>
  );
}

export function MonthYearCell({ month, year }: { month: number; year: number }) {
  return (
    <TableCell className="text-muted-foreground">
      <span className="inline-flex items-center gap-1.5">
        <CalendarDays className="size-3.5 shrink-0 text-muted-foreground/80" />
        {formatMonthYear(month, year)}
      </span>
    </TableCell>
  );
}

export function DueDayCell({ day }: { day: number }) {
  return (
    <TableCell className="text-muted-foreground">
      <span className="inline-flex items-center gap-1.5">
        <CalendarDays className="size-3.5 shrink-0 text-muted-foreground/80" />
        {formatDueDay(day)}
      </span>
    </TableCell>
  );
}

export function TextCell({ children, className }: { children: ReactNode; className?: string }) {
  return <TableCell className={className}>{children}</TableCell>;
}

export function CategoryTag({
  color,
  icon: Icon = Tag,
  name,
}: {
  color?: string | null;
  icon?: LucideIcon;
  name: string;
}) {
  return (
    <span
      className="inline-flex w-fit items-center gap-1.5 rounded-full border border-transparent px-2 py-0.5 text-xs font-semibold text-white"
      style={{ backgroundImage: resolveColorGradient(color) }}
    >
      <Icon className="shrink-0" size={12} />
      {name}
    </span>
  );
}

export function CardTag({ color, name }: { color?: string | null; name: string }) {
  return (
    <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[var(--finansee-surface-elevated)] px-2 py-0.5 text-xs font-semibold text-foreground">
      <span
        className="size-2 shrink-0 rounded-full"
        style={color ? colorGradientStyle(color) : { backgroundImage: "var(--finansee-gradient)" }}
      />
      {name}
    </span>
  );
}

export function StatusCell({ label, tone = "muted" }: { label: string; tone?: StatusTone }) {
  return (
    <TableCell>
      <span className={cn("badge", statusToneClass[tone])}>{label}</span>
    </TableCell>
  );
}

export function ActionsCell({
  onEdit,
  onDelete,
}: {
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  return (
    <TableCell className="whitespace-nowrap text-right">
      <TableActions onDelete={onDelete} onEdit={onEdit} />
    </TableCell>
  );
}

export function invoiceStatusTone(status: "ABERTA" | "FECHADA" | "PAGA"): StatusTone {
  if (status === "PAGA") return "success";
  if (status === "FECHADA") return "warning";
  return "muted";
}

export function invoiceStatusLabel(status: "ABERTA" | "FECHADA" | "PAGA") {
  if (status === "PAGA") return "Paga";
  if (status === "FECHADA") return "Fechada";
  return "Aberta";
}

export function debtStatusTone(isPaid: boolean): StatusTone {
  return isPaid ? "success" : "warning";
}

export { columnIcons, formatCurrency, formatDate, formatDueDay, formatMonthYear };
