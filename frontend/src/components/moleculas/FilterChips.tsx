import type { ComponentType } from "react";
import { Button } from "@/components/atoms/Button";
import { cn } from "@/lib/utils";
import styles from "./FilterChips.module.css";

export type FilterChipOption<T extends string> = {
  icon?: ComponentType<{ size?: number; className?: string }>;
  id: T;
  label: string;
};

type FilterChipsProps<T extends string> = {
  "aria-label"?: string;
  className?: string;
  label?: string;
  onChange: (id: T) => void;
  options: FilterChipOption<T>[];
  value: T;
};

export function FilterChips<T extends string>({
  "aria-label": ariaLabel,
  className,
  label,
  onChange,
  options,
  value,
}: FilterChipsProps<T>) {
  return (
    <section aria-label={ariaLabel ?? label} className={cn(styles.filters, className)}>
      {label ? <div className={styles.filtersLabel}>{label}</div> : null}
      <div className={styles.filterList} role="tablist">
        {options.map((option) => {
          const Icon = option.icon;
          const isActive = value === option.id;

          return (
            <Button
              key={option.id}
              aria-pressed={isActive}
              className={cn(
                "h-8 gap-1.5 rounded-full px-3 text-[0.78rem] font-semibold",
                !isActive && styles.filterChipInactive,
                isActive && styles.filterChipActive
              )}
              onClick={() => onChange(option.id)}
              role="tab"
              size="sm"
              type="button"
              variant={isActive ? "white" : "outline"}
            >
              {Icon ? <Icon aria-hidden className="shrink-0" size={14} /> : null}
              {option.label}
            </Button>
          );
        })}
      </div>
    </section>
  );
}
