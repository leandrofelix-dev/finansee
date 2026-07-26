import type { ReactNode } from "react";

import { SheetDescription, SheetHeader, SheetTitle } from "@/components/atoms/sheet";
import type { useBottomSheetDrag } from "@/hooks/useBottomSheetDrag";

type SheetDrag = ReturnType<typeof useBottomSheetDrag>;

export function BottomSheetHandle({
  description,
  sheetDrag,
  title,
}: {
  description?: ReactNode;
  sheetDrag: SheetDrag;
  title: string;
}) {
  return (
    <div
      aria-label={
        sheetDrag.expanded
          ? "Arraste para reduzir"
          : "Arraste para cima para tela cheia ou para baixo para fechar"
      }
      className="flex shrink-0 touch-none cursor-grab flex-col items-center px-4 pb-1 pt-2 active:cursor-grabbing"
      {...sheetDrag.handleBind}
    >
      <div className="h-1 w-10 shrink-0 rounded-full bg-muted-foreground/40" />
      <SheetHeader className="w-full px-0 pb-2 pt-3">
        <SheetTitle className="text-center text-base font-semibold">{title}</SheetTitle>
        {description ? (
          typeof description === "string" ? (
            <SheetDescription className="text-center">{description}</SheetDescription>
          ) : (
            description
          )
        ) : null}
      </SheetHeader>
    </div>
  );
}
