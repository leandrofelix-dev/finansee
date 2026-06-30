import { Link } from "react-router-dom";
import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { ChevronDown, Pin } from "lucide-react";
import { FinanceeLogo } from "@/components/atoms/FinanceeLogo";
import { Separator } from "@/components/atoms/separator";
import { UserAvatarButton } from "@/components/organismos/UserAvatarButton";
import {
  incomeLinks,
  isLinkActive,
  mainLinks,
  managementLinks,
  navSections,
  timelineLink,
} from "@/lib/navigation";
import { cn } from "@/lib/utils";

const SIDEBAR_PINNED_KEY = "financee-sidebar-pinned";
const SIDEBAR_HOVER_DELAY_MS = 100;

const navItemClassName =
  "sidebar-nav-item flex items-center gap-2 rounded-full py-2.5 text-sm font-medium leading-5 transition-colors [&_svg]:shrink-0";

function NavItemLabel({ expanded, children }: { expanded: boolean; children: ReactNode }) {
  return (
    <span aria-hidden={!expanded} className="sidebar-nav-label min-w-0 truncate">
      {children}
    </span>
  );
}

function navItemStateClassName(isActive: boolean) {
  return isActive
    ? "bg-[image:var(--financee-gradient)] text-white [&_svg]:text-white"
    : "text-muted-foreground hover:bg-[var(--financee-surface-elevated)] hover:text-foreground";
}

function NavLink({
  href,
  label,
  icon: Icon,
  pathname,
  exact,
  expanded,
}: {
  href: string;
  label: string;
  icon: ComponentType<{ size?: number }>;
  pathname: string;
  exact?: boolean;
  expanded: boolean;
}) {
  const isActive = isLinkActive(pathname, href, exact);

  return (
    <Link
      aria-current={isActive ? "page" : undefined}
      aria-label={label}
      className={cn(
        navItemClassName,
        expanded ? "gap-2 px-3" : "w-full justify-center gap-0 px-0",
        navItemStateClassName(isActive)
      )}
      title={expanded ? undefined : label}
      to={href}
    >
      <Icon size={17} />
      <NavItemLabel expanded={expanded}>{label}</NavItemLabel>
    </Link>
  );
}

function NavSection({
  id,
  label,
  icon: Icon,
  links,
  pathname,
  open,
  onToggle,
  expanded,
}: {
  id: string;
  label: string;
  icon: ComponentType<{ size?: number }>;
  links: Array<{ href: string; label: string; icon: ComponentType<{ size?: number }>; exact?: boolean }>;
  pathname: string;
  open: boolean;
  onToggle: (id: string) => void;
  expanded: boolean;
}) {
  const sectionActive = links.some((link) => isLinkActive(pathname, link.href, link.exact));
  const showChildren = expanded && open;

  return (
    <div className="grid gap-1">
      <button
        aria-expanded={showChildren}
        aria-label={label}
        className={cn(
          navItemClassName,
          "w-full appearance-none border-0 bg-transparent",
          expanded ? "gap-2 px-3 text-left" : "justify-center gap-0 px-0",
          navItemStateClassName(sectionActive && !expanded)
        )}
        onClick={() => expanded && onToggle(id)}
        title={expanded ? undefined : label}
        type="button"
      >
        <Icon size={17} />
        <NavItemLabel expanded={expanded}>{label}</NavItemLabel>
        <ChevronDown
          className={cn("sidebar-nav-chevron shrink-0", open && "rotate-180")}
          size={15}
        />
      </button>
      {showChildren ? (
        <div className="ml-3 grid gap-1 border-l border-[var(--financee-border)] pl-3">
          {links.map((link) => (
            <NavLink key={link.href} {...link} expanded={expanded} pathname={pathname} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function readPinnedPreference() {
  try {
    return localStorage.getItem(SIDEBAR_PINNED_KEY) === "true";
  } catch {
    return false;
  }
}

export function Sidebar() {
  const { pathname } = useLocation();
  const [pinned, setPinned] = useState(readPinnedPreference);
  const [hovered, setHovered] = useState(false);
  const hoverTimeoutRef = useRef<number | null>(null);
  const expanded = pinned || hovered;

  function clearHoverTimeout() {
    if (hoverTimeoutRef.current !== null) {
      window.clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
  }

  function scheduleHover(next: boolean) {
    clearHoverTimeout();
    hoverTimeoutRef.current = window.setTimeout(() => {
      setHovered(next);
      hoverTimeoutRef.current = null;
    }, SIDEBAR_HOVER_DELAY_MS);
  }

  useEffect(() => clearHoverTimeout, []);

  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    creditCards: true,
    outcome: true,
  });

  function toggleSection(id: string) {
    setOpenSections((current) => ({ ...current, [id]: !current[id] }));
  }

  function togglePinned() {
    setPinned((current) => {
      const next = !current;

      try {
        localStorage.setItem(SIDEBAR_PINNED_KEY, String(next));
      } catch {
        // ignore storage errors
      }

      return next;
    });
  }

  return (
    <aside
      aria-label="Menu lateral"
      className="sidebar-rail hidden shrink-0 md:block"
      data-expanded={expanded || undefined}
    >
      <div
        className="sidebar-fixed"
        onMouseEnter={() => scheduleHover(true)}
        onMouseLeave={() => scheduleHover(false)}
      >
        <div className="sidebar-suspended">
          <div className="sidebar-inner">
            <div className="sidebar-logo px-1 pb-1">
              <div className="sidebar-logo__wordmark">
                <FinanceeLogo size="md" />
              </div>
              <div className="sidebar-logo__mark">
                <FinanceeLogo showWordmark={false} size="sm" />
              </div>
            </div>

            <nav
              aria-label="Navegação principal"
              className={cn(
                "min-h-0 flex-1 overflow-y-auto overscroll-contain",
                expanded ? "pr-1" : "pr-0"
              )}
            >
              <div className="grid content-start gap-1">
                <div className="grid gap-0.5">
                  {mainLinks.map((link) => (
                    <NavLink key={link.href} {...link} expanded={expanded} pathname={pathname} />
                  ))}
                </div>

                <NavLink {...timelineLink} expanded={expanded} pathname={pathname} />

                <Separator className="sidebar-separator bg-[var(--financee-border)]" />

                <NavLink {...incomeLinks[0]} expanded={expanded} pathname={pathname} />

                <NavSection
                  {...navSections.outcome}
                  expanded={expanded}
                  onToggle={toggleSection}
                  open={openSections.outcome}
                  pathname={pathname}
                />

                <NavSection
                  {...navSections.creditCards}
                  expanded={expanded}
                  onToggle={toggleSection}
                  open={openSections.creditCards}
                  pathname={pathname}
                />

                {managementLinks
                  .filter((link) => link.href !== "/profile")
                  .map((link) => (
                    <NavLink key={link.href} {...link} expanded={expanded} pathname={pathname} />
                  ))}
              </div>
            </nav>

            <div className="shrink-0 grid gap-2 border-t border-[var(--financee-border)] pt-3">
              <UserAvatarButton expanded={expanded} variant="sidebar" />
              <button
                aria-label={pinned ? "Desafixar menu lateral" : "Fixar menu lateral expandido"}
                aria-pressed={pinned}
                className={cn(
                  "sidebar-pin mx-auto flex size-7 shrink-0 items-center justify-center rounded-full border-0",
                  pinned
                    ? "bg-[image:var(--financee-gradient)] text-white shadow-sm"
                    : "bg-transparent text-muted-foreground/45 hover:bg-[var(--financee-surface-elevated)] hover:text-muted-foreground"
                )}
                onClick={togglePinned}
                title={pinned ? "Menu fixado" : "Fixar menu expandido"}
                type="button"
              >
                <Pin
                  aria-hidden
                  className={cn("transition-transform", pinned && "fill-current")}
                  size={14}
                  strokeWidth={2.25}
                />
              </button>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
