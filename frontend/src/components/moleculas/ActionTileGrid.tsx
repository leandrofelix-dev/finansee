import { cn } from "@/lib/utils";
import type { ComponentType, ReactNode } from "react";

export function ActionTileGrid({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cn("grid grid-cols-2 gap-3 sm:grid-cols-4", className)}>{children}</div>;
}

export function ActionTile({
  icon: Icon,
  label,
  onClick,
}: {
  icon: ComponentType<{ size?: number }>;
  label: string;
  onClick?: () => void;
}) {
  return (
    <button
      className="flex flex-col items-center gap-2 rounded-[var(--finansee-radius)] bg-[var(--finansee-surface-elevated)] px-3 py-4 text-center transition-colors hover:bg-[var(--finansee-hover)]"
      onClick={onClick}
      type="button"
    >
      <span className="grid size-10 place-items-center rounded-[var(--finansee-radius-sm)] bg-[var(--finansee-surface)] text-foreground">
        <Icon size={18} />
      </span>
      <span className="text-xs font-medium text-foreground">{label}</span>
    </button>
  );
}
