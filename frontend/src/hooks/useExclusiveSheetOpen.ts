import { useCallback, useEffect, useRef, useState } from "react";

type SheetListener = (activeId: string | null) => void;

let activeSheetId: string | null = null;
const listeners = new Set<SheetListener>();

function notify(nextActiveId: string | null) {
  activeSheetId = nextActiveId;
  for (const listener of listeners) {
    listener(nextActiveId);
  }
}

function claimSheet(id: string) {
  notify(id);
}

function releaseSheet(id: string) {
  if (activeSheetId === id) {
    notify(null);
  }
}

/**
 * Controlled open state for bottom sheets that closes any other exclusive sheet when opened.
 */
export function useExclusiveSheetOpen(sheetId: string, onExternalClose?: () => void) {
  const [open, setOpen] = useState(false);
  const onExternalCloseRef = useRef(onExternalClose);
  onExternalCloseRef.current = onExternalClose;

  useEffect(() => {
    const onActiveChange = (activeId: string | null) => {
      if (activeId !== null && activeId !== sheetId) {
        setOpen((wasOpen) => {
          if (wasOpen) {
            queueMicrotask(() => onExternalCloseRef.current?.());
          }
          return false;
        });
      }
    };

    listeners.add(onActiveChange);
    return () => {
      listeners.delete(onActiveChange);
      releaseSheet(sheetId);
    };
  }, [sheetId]);

  const setExclusiveOpen = useCallback(
    (nextOpen: boolean) => {
      if (nextOpen) {
        claimSheet(sheetId);
        setOpen(true);
        return;
      }

      releaseSheet(sheetId);
      setOpen(false);
    },
    [sheetId]
  );

  return [open, setExclusiveOpen] as const;
}
