import { cn } from "@/lib/utils";

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  className,
}: {
  options: Array<{ id: T; label: string }>;
  value: T;
  onChange: (id: T) => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-1 rounded-[var(--finansee-radius)] bg-[var(--finansee-surface-elevated)] p-1",
        className
      )}
      role="tablist"
    >
      {options.map((option) => {
        const active = option.id === value;
        return (
          <button
            aria-selected={active}
            className={cn(
              "rounded-[calc(var(--finansee-radius)-4px)] px-3 py-2 text-sm font-semibold transition-colors",
              active
                ? "bg-white text-black [html.light_&]:bg-black [html.light_&]:text-white"
                : "bg-transparent text-muted-foreground hover:text-foreground"
            )}
            key={option.id}
            onClick={() => onChange(option.id)}
            role="tab"
            type="button"
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
