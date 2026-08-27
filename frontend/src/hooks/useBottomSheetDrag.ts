import { useCallback, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";

import { cn } from "@/lib/utils";

const DISMISS_DISTANCE_PX = 96;
const EXPAND_DISTANCE_PX = 72;
const COLLAPSE_DISTANCE_PX = 96;
const DISMISS_VELOCITY_PX_PER_MS = 0.45;
const EXPAND_VELOCITY_PX_PER_MS = -0.4;
const MAX_DISMISS_DRAG_PX = 320;

export type BottomSheetSnap = "default" | "expanded";

type UseBottomSheetDragOptions = {
  onDismiss: () => void;
  enabled?: boolean;
};

function viewportHeight() {
  return window.visualViewport?.height ?? window.innerHeight;
}

/**
 * Bottom-sheet drag: pull down to dismiss (or collapse from fullscreen),
 * pull up to expand to fullscreen.
 */
export function useBottomSheetDrag({ onDismiss, enabled = true }: UseBottomSheetDragOptions) {
  const [snap, setSnap] = useState<BottomSheetSnap>("default");
  const [offsetY, setOffsetY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const snapRef = useRef<BottomSheetSnap>("default");
  const startYRef = useRef(0);
  const startHeightRef = useRef(0);
  const offsetRef = useRef(0);
  const lastYRef = useRef(0);
  const lastTimeRef = useRef(0);
  const velocityRef = useRef(0);
  const draggingRef = useRef(false);

  const reset = useCallback(() => {
    draggingRef.current = false;
    offsetRef.current = 0;
    velocityRef.current = 0;
    startHeightRef.current = 0;
    snapRef.current = "default";
    setDragging(false);
    setOffsetY(0);
    setSnap("default");
  }, []);

  const setSnapState = useCallback((next: BottomSheetSnap) => {
    snapRef.current = next;
    setSnap(next);
  }, []);

  const onPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (!enabled || event.button !== 0) {
        return;
      }

      const sheet = event.currentTarget.closest("[data-slot='sheet-content']");
      startHeightRef.current = sheet?.getBoundingClientRect().height ?? 0;
      draggingRef.current = true;
      startYRef.current = event.clientY;
      lastYRef.current = event.clientY;
      lastTimeRef.current = event.timeStamp;
      velocityRef.current = 0;
      offsetRef.current = 0;
      setDragging(true);
      setOffsetY(0);
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    [enabled]
  );

  const onPointerMove = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    if (!draggingRef.current) {
      return;
    }

    const raw = event.clientY - startYRef.current;
    const maxUp = Math.max(0, viewportHeight() - startHeightRef.current);
    const dy =
      snapRef.current === "expanded"
        ? Math.max(0, raw)
        : Math.max(-maxUp, Math.min(MAX_DISMISS_DRAG_PX, raw));

    const dt = event.timeStamp - lastTimeRef.current;
    if (dt > 0) {
      velocityRef.current = (event.clientY - lastYRef.current) / dt;
    }
    lastYRef.current = event.clientY;
    lastTimeRef.current = event.timeStamp;
    offsetRef.current = dy;
    setOffsetY(dy);
  }, []);

  const onPointerUp = useCallback(() => {
    if (!draggingRef.current) {
      return;
    }

    const dy = offsetRef.current;
    const velocity = velocityRef.current;
    const currentSnap = snapRef.current;

    draggingRef.current = false;
    setDragging(false);
    offsetRef.current = 0;
    setOffsetY(0);

    if (currentSnap === "expanded") {
      if (dy >= COLLAPSE_DISTANCE_PX || velocity >= DISMISS_VELOCITY_PX_PER_MS) {
        setSnapState("default");
      }
      return;
    }

    if (dy <= -EXPAND_DISTANCE_PX || velocity <= EXPAND_VELOCITY_PX_PER_MS) {
      setSnapState("expanded");
      return;
    }

    if (dy >= DISMISS_DISTANCE_PX || velocity >= DISMISS_VELOCITY_PX_PER_MS) {
      onDismiss();
      return;
    }
  }, [onDismiss, setSnapState]);

  const expanded = snap === "expanded";
  const stretching = !expanded && offsetY < 0;
  const stretchHeight = stretching ? startHeightRef.current - offsetY : 0;

  const sheetStyle: CSSProperties | undefined = (() => {
    if (offsetY === 0) {
      return undefined;
    }

    const style: CSSProperties = {
      transition: dragging ? "none" : undefined,
    };

    if (offsetY > 0) {
      style.transform = `translate3d(0, ${offsetY}px, 0)`;
      return style;
    }

    if (stretchHeight > 0) {
      style.height = stretchHeight;
      style.maxHeight = "100dvh";
      return style;
    }

    return undefined;
  })();

  const sheetClassName = cn(
    dragging && "!transition-none",
    // Keep `transform` in the transition list so open/close slide-up is not overridden.
    "duration-300 ease-out transition-[height,max-height,border-radius,padding,transform,opacity]",
    expanded &&
      "!rounded-none border-0 pt-[env(safe-area-inset-top)] data-[side=bottom]:h-dvh data-[side=bottom]:max-h-dvh"
  );

  return {
    dragging,
    expanded,
    offsetY,
    snap,
    stretching,
    reset,
    sheetClassName,
    sheetStyle,
    handleBind: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: onPointerUp,
    },
  };
}
