import { cn } from "@/lib/utils";
import { ChevronRight } from "lucide-react";
import type { ComponentType, ReactNode } from "react";

export function ChevronRow({
  icon: Icon,
  label,
  value,
  onClick,
  className,
}: {
  icon?: ComponentType<{ size?: number; className?: string }>;
  label: string;
  value?: ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button
      className={cn(
        "flex w-full items-center gap-3 border-b border-[color-mix(in_srgb,var(--finansee-border)_80%,transparent)] py-3.5 text-left last:border-b-0",
        onClick ? "cursor-pointer" : "cursor-default",
        className
      )}
      onClick={onClick}
      type="button"
    >
      {Icon ? (
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--finansee-surface-elevated)] text-foreground">
          <Icon size={16} />
        </span>
      ) : null}
      <span className="min-w-0 flex-1 text-sm font-medium text-foreground">{label}</span>
      {value ? <span className="text-sm font-semibold tabular-nums text-foreground">{value}</span> : null}
      {onClick ? <ChevronRight className="shrink-0 text-muted-foreground" size={16} /> : null}
    </button>
  );
}
