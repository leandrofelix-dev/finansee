import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { Loader2, MoreHorizontal } from "lucide-react";
import { MobileOptionSheet } from "@/components/moleculas/MobileOptionSheet";
import { UserAvatar } from "@/components/atoms/UserAvatar";
import { useMobileOptionSheet } from "@/hooks/useMobileOptionSheet";
import { authClient } from "@/lib/auth-client";
import { dockMoreLinks, dockPrimaryLinks, isLinkActive } from "@/lib/navigation";
import { cn } from "@/lib/utils";

const TAP_THRESHOLD_PX = 10;

type DockSlot =
  | {
      id: string;
      kind: "link";
      href: string;
      label: string;
      icon: React.ComponentType<{ size?: number; className?: string }>;
      exact?: boolean;
    }
  | {
      id: "more";
      kind: "more";
      label: string;
    }
  | {
      id: "profile";
      kind: "profile";
      label: string;
    };

const dockSlots: DockSlot[] = [
  ...dockPrimaryLinks.map(
    (link): DockSlot => ({
      id: link.href,
      kind: "link",
      href: link.href,
      label: link.label,
      icon: link.icon,
      exact: link.exact,
    })
  ),
  { id: "more", kind: "more", label: "Mais opções" },
  { id: "profile", kind: "profile", label: "Meu perfil" },
];

function nearestIndex(x: number, centers: number[]) {
  let best = 0;
  let bestDist = Number.POSITIVE_INFINITY;
  for (let i = 0; i < centers.length; i += 1) {
    const dist = Math.abs(centers[i]! - x);
    if (dist < bestDist) {
      bestDist = dist;
      best = i;
    }
  }
  return best;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function BottomDock() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const {
    open: moreOpen,
    setOpen: setMoreOpen,
    sheetDrag: moreSheetDrag,
    handleOpenChange: handleMoreOpenChange,
  } = useMobileOptionSheet();
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user;
  const displayName = user?.name?.trim() || user?.email || "Usuário";

  const trackRef = useRef<HTMLDivElement>(null);
  const slotRefs = useRef<Array<HTMLElement | null>>([]);
  const centersRef = useRef<number[]>([]);
  const thumbXRef = useRef(0);
  const dragRef = useRef<{
    pointerId: number;
    originX: number;
    thumbOrigin: number;
    pressIndex: number;
    moved: boolean;
  } | null>(null);

  const [thumbX, setThumbX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const setThumbPosition = useCallback((x: number) => {
    thumbXRef.current = x;
    setThumbX(x);
  }, []);

  const isMoreRouteActive = dockMoreLinks.some((link) =>
    isLinkActive(pathname, link.href, link.exact)
  );
  const isProfileActive = isLinkActive(pathname, "/profile");

  const activeIndex = (() => {
    if (moreOpen) {
      return dockSlots.findIndex((slot) => slot.kind === "more");
    }
    if (isProfileActive) {
      return dockSlots.findIndex((slot) => slot.kind === "profile");
    }
    const linkIndex = dockSlots.findIndex(
      (slot) =>
        slot.kind === "link" && isLinkActive(pathname, slot.href, slot.exact)
    );
    if (linkIndex >= 0) {
      return linkIndex;
    }
    if (isMoreRouteActive) {
      return dockSlots.findIndex((slot) => slot.kind === "more");
    }
    return 0;
  })();

  const measureCenters = useCallback(() => {
    const track = trackRef.current;
    if (!track) {
      return [] as number[];
    }
    const trackLeft = track.getBoundingClientRect().left;
    const centers = slotRefs.current.map((slot) => {
      if (!slot) {
        return 0;
      }
      const rect = slot.getBoundingClientRect();
      return rect.left + rect.width / 2 - trackLeft;
    });
    centersRef.current = centers;
    return centers;
  }, []);

  const syncThumbToIndex = useCallback(
    (index: number) => {
      const centers = measureCenters();
      const center = centers[index];
      if (center === undefined) {
        return;
      }
      setThumbPosition(center);
      setHoverIndex(null);
    },
    [measureCenters, setThumbPosition]
  );

  useLayoutEffect(() => {
    if (dragging) {
      return;
    }
    syncThumbToIndex(activeIndex);
  }, [activeIndex, dragging, pathname, syncThumbToIndex]);

  useEffect(() => {
    const onResize = () => {
      if (!dragging) {
        syncThumbToIndex(activeIndex);
      } else {
        measureCenters();
      }
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [activeIndex, dragging, measureCenters, syncThumbToIndex]);

  function activateSlot(index: number) {
    const slot = dockSlots[index];
    if (!slot) {
      return;
    }

    if (slot.kind === "link") {
      setMoreOpen(false);
      if (!isLinkActive(pathname, slot.href, slot.exact)) {
        navigate(slot.href);
      }
      return;
    }

    if (slot.kind === "more") {
      setMoreOpen(true);
      return;
    }

    setMoreOpen(false);
    if (!isProfileActive) {
      navigate("/profile");
    }
  }

  function onSlotPointerDown(event: ReactPointerEvent<HTMLElement>, index: number) {
    if (event.button !== 0) {
      return;
    }

    measureCenters();
    dragRef.current = {
      pointerId: event.pointerId,
      originX: event.clientX,
      thumbOrigin: thumbXRef.current,
      pressIndex: index,
      moved: false,
    };
    setDragging(true);
    setHoverIndex(index);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onSlotPointerMove(event: ReactPointerEvent<HTMLElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }

    const centers = centersRef.current.length ? centersRef.current : measureCenters();
    if (!centers.length) {
      return;
    }

    const delta = event.clientX - drag.originX;
    if (Math.abs(delta) > TAP_THRESHOLD_PX) {
      drag.moved = true;
    }

    if (!drag.moved) {
      return;
    }

    const min = centers[0]!;
    const max = centers[centers.length - 1]!;
    const nextX = clamp(drag.thumbOrigin + delta, min, max);
    setThumbPosition(nextX);
    setHoverIndex(nearestIndex(nextX, centers));
  }

  function finishPointer(event: ReactPointerEvent<HTMLElement>, cancelled: boolean) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }

    const centers = centersRef.current.length ? centersRef.current : measureCenters();
    dragRef.current = null;
    setDragging(false);

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    if (cancelled || !centers.length) {
      syncThumbToIndex(activeIndex);
      return;
    }

    const targetIndex = drag.moved
      ? nearestIndex(thumbXRef.current, centers)
      : drag.pressIndex;
    const targetCenter = centers[targetIndex] ?? thumbXRef.current;
    setThumbPosition(targetCenter);
    setHoverIndex(null);
    activateSlot(targetIndex);
  }

  const visualIndex = hoverIndex ?? activeIndex;

  return (
    <>
      <div className="bottom-dock pointer-events-none md:hidden">
        <nav
          aria-label="Navegação principal"
          className="pointer-events-auto mx-auto flex max-w-md items-center justify-center gap-1"
        >
          <div
            ref={trackRef}
            className="relative flex flex-1 items-center justify-around rounded-full bg-[var(--finansee-surface-elevated)] px-2 py-1.5"
          >
            <div
              aria-hidden
              className={cn(
                "pointer-events-none absolute top-1/2 z-0 size-9 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-sm",
                !dragging && "transition-[left] duration-200 ease-out"
              )}
              style={{ left: thumbX }}
            />

            {dockSlots.map((slot, index) => {
              const selected = visualIndex === index;
              const slotClassName = cn(
                "relative z-10 flex min-w-0 flex-1 touch-none items-center justify-center px-0.5 py-1.5 transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                selected ? "text-black" : "text-muted-foreground"
              );

              if (slot.kind === "link") {
                const Icon = slot.icon;
                return (
                  <Link
                    key={slot.id}
                    ref={(node) => {
                      slotRefs.current[index] = node;
                    }}
                    aria-current={activeIndex === index ? "page" : undefined}
                    aria-label={slot.label}
                    className={slotClassName}
                    draggable={false}
                    to={slot.href}
                    onClick={(event) => {
                      event.preventDefault();
                    }}
                    onPointerCancel={(event) => finishPointer(event, true)}
                    onPointerDown={(event) => onSlotPointerDown(event, index)}
                    onPointerMove={onSlotPointerMove}
                    onPointerUp={(event) => finishPointer(event, false)}
                  >
                    <span className="grid size-9 place-items-center rounded-full">
                      <Icon className="shrink-0" size={17} />
                    </span>
                  </Link>
                );
              }

              if (slot.kind === "more") {
                return (
                  <button
                    key={slot.id}
                    ref={(node) => {
                      slotRefs.current[index] = node;
                    }}
                    aria-current={isMoreRouteActive || moreOpen ? "page" : undefined}
                    aria-expanded={moreOpen}
                    aria-haspopup="dialog"
                    aria-label={slot.label}
                    className={slotClassName}
                    type="button"
                    onPointerCancel={(event) => finishPointer(event, true)}
                    onPointerDown={(event) => onSlotPointerDown(event, index)}
                    onPointerMove={onSlotPointerMove}
                    onPointerUp={(event) => finishPointer(event, false)}
                  >
                    <span className="grid size-9 place-items-center rounded-full">
                      <MoreHorizontal size={17} />
                    </span>
                  </button>
                );
              }

              return (
                <button
                  key={slot.id}
                  ref={(node) => {
                    slotRefs.current[index] = node;
                  }}
                  aria-current={isProfileActive ? "page" : undefined}
                  aria-label={slot.label}
                  className={slotClassName}
                  type="button"
                  onPointerCancel={(event) => finishPointer(event, true)}
                  onPointerDown={(event) => onSlotPointerDown(event, index)}
                  onPointerMove={onSlotPointerMove}
                  onPointerUp={(event) => finishPointer(event, false)}
                >
                  <span
                    className={cn(
                      "grid size-9 shrink-0 place-items-center overflow-hidden rounded-full border transition-colors",
                      selected
                        ? "border-transparent"
                        : "border-[color-mix(in_srgb,var(--finansee-border)_80%,transparent)]"
                    )}
                  >
                    {isPending ? (
                      <Loader2
                        aria-hidden
                        className="size-4 animate-spin text-muted-foreground"
                      />
                    ) : (
                      <UserAvatar
                        className="size-full object-cover"
                        fallbackClassName="size-full text-sm font-semibold text-foreground"
                        image={user?.image}
                        name={displayName}
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      <MobileOptionSheet
        onOpenChange={handleMoreOpenChange}
        open={moreOpen}
        sheetDrag={moreSheetDrag}
        title="Mais opções"
      >
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {dockMoreLinks.map((link) => {
            const active = isLinkActive(pathname, link.href, link.exact);
            const Icon = link.icon;

            return (
              <Link
                key={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center gap-2 rounded-2xl border px-2 py-3 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "border-primary bg-primary/10 text-foreground"
                    : "border-border bg-card text-foreground hover:bg-muted/60"
                )}
                to={link.href}
                onClick={() => setMoreOpen(false)}
              >
                <span
                  className={cn(
                    "inline-flex size-11 shrink-0 items-center justify-center rounded-full",
                    active ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"
                  )}
                >
                  <Icon size={20} />
                </span>
                <span className="line-clamp-2 w-full text-xs font-medium leading-snug">
                  {link.label}
                </span>
              </Link>
            );
          })}
        </div>
      </MobileOptionSheet>
    </>
  );
}
