import type { ReactNode } from "react";
import { X } from "lucide-react";

import { DialogBody, DialogContent, DialogDescription, DialogTitle } from "@/components/atoms/dialog";
import { Sheet, SheetContent } from "@/components/atoms/sheet";
import { IconButton } from "@/components/atoms/Button";
import { BottomSheetHandle } from "@/components/moleculas/BottomSheetHandle";
import { Modal } from "@/components/moleculas/Modal";
import { useBottomSheetDrag } from "@/hooks/useBottomSheetDrag";
import { useIsMobile } from "@/hooks/useIsMobile";
import { cn } from "@/lib/utils";

type FormScreenProps = {
  children: ReactNode;
  onBack: () => void;
  title?: string;
  description?: string;
  /**
   * Mobile: bottom sheet (same pattern as dock / field pickers).
   * Desktop: centered modal (self-contained — do not wrap in Modal).
   */
  sheetMobile?: boolean;
};

function FormDialogChrome({
  children,
  description,
  onBack,
  title,
}: {
  children: ReactNode;
  description?: string;
  onBack: () => void;
  title: string;
}) {
  return (
    <DialogContent
      className="flex max-h-[90vh] w-[min(100%-2rem,860px)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[860px]"
      showCloseButton={false}
      variant="center"
    >
      <div className="flex shrink-0 items-start gap-3 border-b border-border px-6 pt-6 pb-4">
        <div className="min-w-0 flex-1">
          <DialogTitle className="m-0 text-base font-bold text-foreground">{title}</DialogTitle>
          {description ? (
            <DialogDescription className="text-sm text-muted-foreground">{description}</DialogDescription>
          ) : null}
        </div>
        <IconButton
          className="size-9 shrink-0 text-foreground"
          label="Fechar"
          onClick={onBack}
          type="button"
          variant="secondary"
        >
          <X size={18} />
        </IconButton>
      </div>
      <DialogBody className="grid gap-4 pt-4" data-form-screen="default">
        {children}
      </DialogBody>
    </DialogContent>
  );
}

function FormBottomSheet({
  children,
  description,
  onBack,
  title,
}: {
  children: ReactNode;
  description?: string;
  onBack: () => void;
  title: string;
}) {
  const sheetDrag = useBottomSheetDrag({
    enabled: true,
    onDismiss: onBack,
  });

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      sheetDrag.reset();
      onBack();
    }
  }

  return (
    <Sheet onOpenChange={handleOpenChange} open>
      <SheetContent
        className={cn(
          "gap-0 overflow-hidden rounded-t-[var(--finansee-radius-xl)] border-border bg-background p-0",
          "flex max-h-[92dvh] flex-col transition-[height,max-height,border-radius,padding] duration-300 ease-out",
          sheetDrag.expanded &&
            "h-dvh max-h-dvh !rounded-none border-0 pt-[env(safe-area-inset-top)]"
        )}
        side="bottom"
        showCloseButton={false}
      >
        <div
          className={cn("flex min-h-0 flex-1 flex-col", sheetDrag.dragging && "!transition-none")}
          style={sheetDrag.sheetStyle}
        >
          <BottomSheetHandle description={description} sheetDrag={sheetDrag} title={title} />
          <div
            className={cn(
              "flex min-h-0 flex-1 flex-col overflow-y-auto px-6 py-4",
              sheetDrag.expanded && "min-h-0"
            )}
            data-form-screen="sheet"
          >
            {children}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function FormScreen({
  children,
  onBack,
  title = "Dados do registro",
  description,
  sheetMobile = false,
}: FormScreenProps) {
  const isMobile = useIsMobile();
  const resolvedDescription =
    description ??
    (sheetMobile ? undefined : "preencha os campos abaixo e salve para voltar à listagem");

  if (sheetMobile) {
    if (isMobile) {
      return (
        <FormBottomSheet description={resolvedDescription} onBack={onBack} title={title}>
          {children}
        </FormBottomSheet>
      );
    }

    return (
      <Modal onClose={onBack}>
        <FormDialogChrome description={resolvedDescription} onBack={onBack} title={title}>
          {children}
        </FormDialogChrome>
      </Modal>
    );
  }

  return (
    <FormDialogChrome description={resolvedDescription} onBack={onBack} title={title}>
      {children}
    </FormDialogChrome>
  );
}
