import type { ReactNode } from "react";

import { Sheet, SheetContent } from "@/components/atoms/sheet";
import { BottomSheetHandle } from "@/components/moleculas/BottomSheetHandle";
import type { useBottomSheetDrag } from "@/hooks/useBottomSheetDrag";
import { cn } from "@/lib/utils";

type SheetDrag = ReturnType<typeof useBottomSheetDrag>;

export function MobileOptionSheet({
  bodyClassName,
  children,
  onOpenChange,
  open,
  sheetDrag,
  title,
}: {
  bodyClassName?: string;
  children: ReactNode;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  sheetDrag: SheetDrag;
  title: string;
}) {
  return (
    <Sheet onOpenChange={onOpenChange} open={open}>
      <SheetContent
        className={cn(
          "gap-0 overflow-hidden rounded-t-[var(--finansee-radius-xl)] border-border bg-background p-0",
          "transition-[height,max-height,border-radius,padding] duration-300 ease-out",
          sheetDrag.expanded &&
            "h-dvh max-h-dvh !rounded-none border-0 pt-[env(safe-area-inset-top)]"
        )}
        side="bottom"
        showCloseButton={false}
      >
        <div
          className={cn(
            "flex min-h-0 flex-1 flex-col pb-[max(1.25rem,calc(0.75rem+env(safe-area-inset-bottom)))] pt-1",
            sheetDrag.dragging && "!transition-none"
          )}
          style={sheetDrag.sheetStyle}
        >
          <BottomSheetHandle sheetDrag={sheetDrag} title={title} />
          <div
            className={cn(
              "overflow-y-auto px-4 pb-3",
              sheetDrag.expanded ? "min-h-0 flex-1" : "max-h-[min(60vh,28rem)]",
              bodyClassName
            )}
          >
            {children}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function MobileOptionRow({
  children,
  onClick,
  selected,
}: {
  children: ReactNode;
  onClick: () => void;
  selected?: boolean;
}) {
  return (
    <button
      aria-pressed={selected}
      className={cn(
        "flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left text-sm font-medium transition-colors",
        selected
          ? "border-primary bg-primary/10 text-foreground"
          : "border-border bg-card text-foreground hover:bg-muted/60"
      )}
      onClick={onClick}
      type="button"
    >
      {children}
    </button>
  );
}
