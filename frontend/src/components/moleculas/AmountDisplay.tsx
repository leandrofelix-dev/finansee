import { useHideValues } from "@/hooks/useHideValues";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";

export function AmountDisplay({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  // Subscribe so amounts update immediately when the eye toggle flips.
  useHideValues();
  return <span className={cn("finansee-amount tabular-nums", className)}>{formatCurrency(value)}</span>;
}
