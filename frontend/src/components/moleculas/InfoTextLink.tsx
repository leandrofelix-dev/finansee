import { Info } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ButtonHTMLAttributes } from "react";

export function InfoTextLink({
  children,
  className,
  iconSize = 14,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { iconSize?: number }) {
  return (
    <button
      className={cn(
        "inline-flex items-center gap-1.5 text-sm font-medium text-[var(--finansee-muted)] hover:text-foreground",
        className
      )}
      type="button"
      {...props}
    >
      <Info size={iconSize} />
      {children}
    </button>
  );
}
