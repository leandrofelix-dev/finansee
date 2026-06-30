import { Link } from "react-router-dom";
import { useState, type ComponentType, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { FinanceeLogo } from "@/components/atoms/FinanceeLogo";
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

const navItemClassName =
  "flex items-center gap-2 rounded-full px-3 py-2.5 text-sm font-medium leading-5 transition-colors [&_svg]:shrink-0";

function NavItemLabel({ children }: { children: ReactNode }) {
  return <span className="min-w-0 truncate">{children}</span>;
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
      className={cn(navItemClassName, navItemStateClassName(isActive))}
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
  return (
    <div className="grid gap-1">
      <button
        aria-expanded={open}
        className={cn(
          navItemClassName,
          "w-full appearance-none border-0 bg-transparent text-left",
          navItemStateClassName(false)
        )}
        onClick={() => onToggle(id)}
        type="button"
      >
        <Icon size={17} />
        <NavItemLabel>{label}</NavItemLabel>
        <ChevronDown className={cn("ml-auto transition-transform", open && "rotate-180")} size={15} />
      </button>
      {open ? (
        <div className="ml-3 grid gap-1 border-l border-[var(--financee-border)] pl-3">
          {links.map((link) => (
            <NavLink key={link.href} {...link} pathname={pathname} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function Sidebar() {
  const { pathname } = useLocation();
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    creditCards: true,
    outcome: true,
  });

  function toggleSection(id: string) {
    setOpenSections((current) => ({ ...current, [id]: !current[id] }));
  }

  return (
    <aside className="sticky top-4 hidden h-[calc(100vh-2rem)] w-64 shrink-0 md:block">
      <div className="flex h-full flex-col gap-5 p-2">
        <div className="px-2 pb-1">
          <FinanceeLogo size="xl" />
        </div>

        <nav className="grid gap-1 overflow-y-auto pr-1" aria-label="Navegação principal">
          <div className="grid gap-0.5">
            {mainLinks.map((link) => (
              <NavLink key={link.href} {...link} pathname={pathname} />
            ))}
          </div>

          <NavLink {...timelineLink} pathname={pathname} />

          <Separator className="my-2 bg-[var(--financee-border)]" />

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

          {managementLinks.map((link) => (
            <NavLink key={link.href} {...link} pathname={pathname} />
          ))}
        </nav>
      </div>
    </aside>
  );
}
