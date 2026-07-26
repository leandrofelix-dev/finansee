import { useId, useRef } from "react";

import { useBottomSheetDrag } from "@/hooks/useBottomSheetDrag";
import { useExclusiveSheetOpen } from "@/hooks/useExclusiveSheetOpen";

/**
 * Open state + drag handlers for exclusive mobile option sheets
 * (closes sibling sheets when opened).
 */
export function useMobileOptionSheet(enabled = true) {
  const sheetId = useId();
  const dragRef = useRef<{ reset: () => void } | null>(null);
  const [open, setOpen] = useExclusiveSheetOpen(sheetId, () => dragRef.current?.reset());
  const sheetDrag = useBottomSheetDrag({
    enabled: enabled && open,
    onDismiss: () => setOpen(false),
  });
  dragRef.current = sheetDrag;

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      sheetDrag.reset();
    }
    setOpen(nextOpen);
  }

  return { open, setOpen, sheetDrag, handleOpenChange };
}
