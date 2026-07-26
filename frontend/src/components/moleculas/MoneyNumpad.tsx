import { Delete } from "lucide-react";

import { Button } from "@/components/atoms/Button";
import { cn } from "@/lib/utils";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "backspace", "0", "confirm"] as const;

type MoneyNumpadProps = {
  onDigit: (digit: string) => void;
  onBackspace: () => void;
  onConfirm: () => void;
  className?: string;
  /** Stretch keys to fill the available height (fullscreen bottom sheet). */
  fill?: boolean;
};

export function MoneyNumpad({
  onDigit,
  onBackspace,
  onConfirm,
  className,
  fill = false,
}: MoneyNumpadProps) {
  const keyClassName = cn(
    "rounded-2xl font-semibold",
    fill
      ? "!h-full min-h-0 w-full text-2xl"
      : "h-14 text-xl tabular-nums"
  );

  return (
    <div
      aria-label="Teclado numérico"
      className={cn(
        "grid grid-cols-3",
        fill ? "min-h-0 flex-1 grid-rows-4 gap-2.5" : "gap-2",
        className
      )}
      role="group"
    >
      {KEYS.map((key) => {
        if (key === "backspace") {
          return (
            <Button
              aria-label="Apagar"
              className={cn(keyClassName, !fill && "text-lg")}
              key={key}
              onClick={onBackspace}
              type="button"
              variant="secondary"
            >
              <Delete size={fill ? 26 : 22} />
            </Button>
          );
        }

        if (key === "confirm") {
          return (
            <Button
              aria-label="Confirmar"
              className={cn(keyClassName, "text-base")}
              key={key}
              onClick={onConfirm}
              type="button"
            >
              OK
            </Button>
          );
        }

        return (
          <Button
            className={cn(keyClassName, "tabular-nums")}
            key={key}
            onClick={() => onDigit(key)}
            type="button"
            variant="secondary"
          >
            {key}
          </Button>
        );
      })}
    </div>
  );
}
