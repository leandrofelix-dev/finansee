import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import styles from "./ChartTooltip.module.css";

type TooltipTone = "default" | "positive" | "negative";

function ChartTooltipRow({
  children,
  className,
  icon: Icon,
  iconClassName,
  iconSize = "sm",
  textClassName,
}: {
  children: ReactNode;
  className?: string;
  icon?: LucideIcon;
  iconClassName?: string;
  iconSize?: "sm" | "md";
  textClassName?: string;
}) {
  return (
    <div className={cn(styles.row, className)}>
      {Icon ? (
        <Icon
          aria-hidden
          className={cn(iconSize === "md" ? styles.iconMd : styles.iconSm, iconClassName)}
          strokeWidth={2.1}
        />
      ) : null}
      <span className={cn(styles.rowText, textClassName)}>{children}</span>
    </div>
  );
}

export function ChartTooltipContent({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cn(styles.content, className)}>{children}</div>;
}

export function ChartTooltipTitle({
  children,
  icon,
  iconClassName,
}: {
  children: ReactNode;
  icon?: LucideIcon;
  iconClassName?: string;
}) {
  return (
    <ChartTooltipRow icon={icon} iconClassName={iconClassName} textClassName={styles.title}>
      {children}
    </ChartTooltipRow>
  );
}

export function ChartTooltipValue({
  children,
  className,
  icon,
  iconClassName,
  tone = "default",
}: {
  children: ReactNode;
  className?: string;
  icon?: LucideIcon;
  iconClassName?: string;
  tone?: TooltipTone;
}) {
  return (
    <ChartTooltipRow
      icon={icon}
      iconClassName={iconClassName}
      iconSize="md"
      textClassName={cn(
        styles.value,
        tone === "positive" && styles.positive,
        tone === "negative" && styles.negative,
        className
      )}
    >
      {children}
    </ChartTooltipRow>
  );
}

export function ChartTooltipMeta({
  children,
  className,
  icon,
  iconClassName,
  strong = false,
  tone = "default",
}: {
  children: ReactNode;
  className?: string;
  icon?: LucideIcon;
  iconClassName?: string;
  strong?: boolean;
  tone?: TooltipTone;
}) {
  return (
    <ChartTooltipRow
      icon={icon}
      iconClassName={iconClassName}
      textClassName={cn(
        styles.meta,
        strong && styles.metaStrong,
        tone === "positive" && styles.positive,
        tone === "negative" && styles.negative,
        className
      )}
    >
      {children}
    </ChartTooltipRow>
  );
}

export const chartTooltipCursor = {
  stroke: "var(--finansee-border)",
  strokeWidth: 1,
};
