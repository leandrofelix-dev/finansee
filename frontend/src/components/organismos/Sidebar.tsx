import { Link } from "react-router-dom";
import { useState, type ComponentType, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { ChevronDown, Pin } from "lucide-react";
import { FinanseeLogo } from "@/components/atoms/FinanseeLogo";
import { Separator } from "@/components/atoms/separator";
import {
  incomeLinks,
  isLinkActive,
  mainLinks,
  managementLinks,
  navSections,
  timelineLink,
} from "@/lib/navigation";
import { cn } from "@/lib/utils";

const SIDEBAR_PINNED_KEY = "finansee-sidebar-pinned";

const navItemClassName =
  "sidebar-nav-item flex items-center rounded-full py-2.5 text-sm font-medium leading-5 transition-colors [&_svg]:shrink-0";

function NavItemLabel({ children }: { children: ReactNode }) {
  return <span className="sidebar-nav-label min-w-0 truncate">{children}</span>;
}

function navItemStateClassName(isActive: boolean) {
  return isActive
    ? "bg-white text-black [&_svg]:text-black"
    : "text-muted-foreground hover:bg-[var(--finansee-surface-elevated)] hover:text-foreground";
}

function NavLink({
  href,
  label,
  icon: Icon,
  pathname,
  exact,
}: {
  href: string;
  label: string;
  icon: ComponentType<{ size?: number }>;
  pathname: string;
  exact?: boolean;
}) {
  const isActive = isLinkActive(pathname, href, exact);

  return (
    <Link
      aria-current={isActive ? "page" : undefined}
      aria-label={label}
      className={cn(navItemClassName, navItemStateClassName(isActive))}
      title={label}
      to={href}
    >
      <Icon size={17} />
      <NavItemLabel>{label}</NavItemLabel>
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
}: {
  id: string;
  label: string;
  icon: ComponentType<{ size?: number }>;
  links: Array<{ href: string; label: string; icon: ComponentType<{ size?: number }>; exact?: boolean }>;
  pathname: string;
  open: boolean;
  onToggle: (id: string) => void;
}) {
  const sectionActive = links.some((link) => isLinkActive(pathname, link.href, link.exact));

  return (
      <div className="grid gap-1">
      <button
        aria-expanded={open}
        aria-label={label}
        className={cn(
          navItemClassName,
          "w-full appearance-none border-0 bg-transparent text-left",
          navItemStateClassName(sectionActive && !open)
        )}
        onClick={() => onToggle(id)}
        title={label}
        type="button"
      >
        <Icon size={17} />
        <NavItemLabel>{label}</NavItemLabel>
        <ChevronDown className={cn("sidebar-nav-chevron shrink-0", open && "rotate-180")} size={15} />
      </button>
      {open ? (
        <div className="sidebar-nav-section-children">
          {links.map((link) => (
            <NavLink key={link.href} {...link} pathname={pathname} />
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
      data-pinned={pinned || undefined}
    >
      <div className="sidebar-fixed">
        <div className="sidebar-suspended">
          <div className="sidebar-inner">
            <div className="sidebar-logo px-1 pb-1">
              <div className="sidebar-logo__wordmark">
                <FinanseeLogo size="md" />
              </div>
              <div className="sidebar-logo__mark">
                <FinanseeLogo showWordmark={false} size="sm" />
              </div>
            </div>

            <nav
              aria-label="Navegação principal"
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1"
            >
              <div className="grid content-start gap-1">
                <div className="grid gap-0.5">
                  {mainLinks.map((link) => (
                    <NavLink key={link.href} {...link} pathname={pathname} />
                  ))}
                </div>

                <NavLink {...timelineLink} pathname={pathname} />

                <Separator className="sidebar-separator bg-[var(--finansee-border)]" />

                <NavLink {...incomeLinks[0]} pathname={pathname} />

                <NavSection
                  {...navSections.outcome}
                  onToggle={toggleSection}
                  open={openSections.outcome}
                  pathname={pathname}
                />

                <NavSection
                  {...navSections.creditCards}
                  onToggle={toggleSection}
                  open={openSections.creditCards}
                  pathname={pathname}
                />

                {managementLinks
                  .filter((link) => link.href !== "/profile")
                  .map((link) => (
                    <NavLink key={link.href} {...link} pathname={pathname} />
                  ))}
              </div>
            </nav>

            <div className="shrink-0 grid gap-2 border-t border-[var(--finansee-border)] pt-3">
              <button
                aria-label={pinned ? "Desafixar menu lateral" : "Fixar menu lateral expandido"}
                aria-pressed={pinned}
                className={cn(
                  "sidebar-pin mx-auto flex size-7 shrink-0 items-center justify-center rounded-full border-0",
                  pinned
                    ? "bg-white text-black shadow-sm"
                    : "bg-transparent text-muted-foreground/45 hover:bg-[var(--finansee-surface-elevated)] hover:text-muted-foreground"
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
