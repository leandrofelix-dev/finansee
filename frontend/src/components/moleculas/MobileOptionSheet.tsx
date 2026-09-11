import type { ReactNode } from "react";

import { Sheet, SheetContent } from "@/components/atoms/sheet";
import { BottomSheetHandle } from "@/components/moleculas/BottomSheetHandle";
import type { useBottomSheetDrag } from "@/hooks/useBottomSheetDrag";
import { cn } from "@/lib/utils";

type SheetDrag = ReturnType<typeof useBottomSheetDrag>;

export function MobileOptionSheet({
  bodyClassName,
  children,
  description,
  onOpenChange,
  open,
  sheetDrag,
  title,
  titleClassName,
}: {
  bodyClassName?: string;
  children: ReactNode;
  description?: string;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  sheetDrag: SheetDrag;
  title: string;
  titleClassName?: string;
}) {
  return (
    <Sheet onOpenChange={onOpenChange} open={open}>
      <SheetContent
        className={cn(
          "flex flex-col gap-0 overflow-hidden rounded-t-[var(--finansee-radius-xl)] border-border bg-background p-0",
          "transition-[height,max-height,border-radius,padding] duration-300 ease-out",
          sheetDrag.expanded
            ? "h-dvh max-h-dvh !rounded-none border-0 pt-[env(safe-area-inset-top)]"
            : "max-h-[92dvh] min-h-[52dvh]",
          sheetDrag.dragging && "!transition-none"
        )}
        side="bottom"
        showCloseButton={false}
        style={sheetDrag.sheetStyle}
      >
        <div
          className={cn(
            "flex min-h-0 flex-1 flex-col pb-[max(1.25rem,calc(0.75rem+env(safe-area-inset-bottom)))] pt-1",
            sheetDrag.dragging && "!transition-none"
          )}
        >
          <BottomSheetHandle
            description={description}
            sheetDrag={sheetDrag}
            title={title}
            titleClassName={titleClassName}
          />
          <div
            className={cn(
              "min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-3 [-webkit-overflow-scrolling:touch]",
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
