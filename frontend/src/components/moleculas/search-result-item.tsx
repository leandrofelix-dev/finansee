import type { LucideIcon } from "lucide-react";
import { CalendarDays } from "lucide-react";
import type { ReactNode } from "react";

import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export function MetaBadge({
  children,
  tone = "muted",
  className,
}: {
  children: ReactNode;
  tone?: "success" | "warning" | "muted" | "danger";
  className?: string;
}) {
  const toneClass =
    tone === "success"
      ? "badge-success"
      : tone === "warning"
        ? "badge-warning"
        : tone === "danger"
          ? "badge-danger"
          : "";

  return <span className={cn("badge", toneClass, className)}>{children}</span>;
}

export function DateMetaBadge({
  date,
  className,
}: {
  date: Date;
  className?: string;
}) {
  return (
    <MetaBadge className={cn("inline-flex items-center gap-1", className)}>
      <CalendarDays aria-hidden className="size-3 shrink-0 text-muted-foreground/80" />
      {formatDate(date)}
    </MetaBadge>
  );
}

export function searchResultItemClassName(active = false) {
  return cn(
    "flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors",
    active
      ? "bg-[var(--finansee-surface-elevated)] text-foreground"
      : "text-foreground hover:bg-[var(--finansee-hover)]"
  );
}

export function SearchResultItemContent({
  icon: Icon,
  title,
  meta,
  trailing,
  compact = false,
  metaSpread = false,
}: {
  icon: LucideIcon;
  title: string;
  meta?: ReactNode;
  trailing?: ReactNode;
  compact?: boolean;
  metaSpread?: boolean;
}) {
  return (
    <>
      <span
        className={cn(
          "flex shrink-0 items-center justify-center rounded-md text-[var(--finansee-muted)]",
          compact
            ? "size-6 bg-[var(--finansee-surface)] ring-1 ring-[color-mix(in_srgb,var(--finansee-border)_82%,var(--finansee-muted)_18%)]"
            : "mt-0.5 size-8 bg-[var(--finansee-surface)]"
        )}
      >
        <Icon aria-hidden size={compact ? 14 : 16} />
      </span>
      <span className={cn("grid min-w-0 flex-1", compact ? "gap-1" : "gap-1.5")}>
        <span
          className={cn(
            "flex min-w-0 items-center gap-2",
            metaSpread ? "w-full justify-between" : undefined
          )}
        >
          <span className="truncate font-medium leading-snug">{title}</span>
          {metaSpread && trailing ? trailing : null}
        </span>
        {meta ? (
          <span
            className={cn(
              "flex min-w-0 items-center gap-1.5",
              metaSpread ? undefined : "flex-wrap",
              compact && !metaSpread ? "gap-1" : undefined
            )}
          >
            {meta}
          </span>
        ) : null}
      </span>
    </>
  );
}
