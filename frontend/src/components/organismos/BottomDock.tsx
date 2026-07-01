import { Link, useLocation } from "react-router-dom";
import { useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/atoms/sheet";
import { UserAvatarButton } from "@/components/organismos/UserAvatarButton";
import { dockMoreLinks, dockPrimaryLinks, isLinkActive } from "@/lib/navigation";
import { cn } from "@/lib/utils";

function DockLink({
  href,
  label,
  icon: Icon,
  isActive,
  onNavigate,
}: {
  href: string;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  isActive: boolean;
  onNavigate?: () => void;
}) {
  return (
    <Link
      aria-current={isActive ? "page" : undefined}
      aria-label={label}
      className={cn(
        "flex min-w-0 flex-1 items-center justify-center px-0.5 py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        isActive ? "text-foreground" : "text-muted-foreground"
      )}
      to={href}
      onClick={onNavigate}
    >
      <span
        className={cn(
          "grid size-9 place-items-center rounded-full transition-colors",
          isActive ? "bg-white text-black" : "bg-transparent"
        )}
      >
        <Icon className="shrink-0" size={17} />
      </span>
    </Link>
  );
}

export function BottomDock() {
  const { pathname } = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);
  const isMoreActive = dockMoreLinks.some((link) => isLinkActive(pathname, link.href, link.exact));

  return (
    <>
      <div className="bottom-dock pointer-events-none md:hidden">
        <nav
          aria-label="Navegação principal"
          className="pointer-events-auto mx-auto flex max-w-md items-center justify-center gap-1"
        >
          <div className="flex flex-1 items-center justify-around rounded-full bg-[var(--finansee-surface-elevated)] px-2 py-1.5">
            {dockPrimaryLinks.map((link) => (
              <DockLink
                key={link.href}
                href={link.href}
                icon={link.icon}
                isActive={isLinkActive(pathname, link.href, link.exact)}
                label={link.label}
              />
            ))}

            <button
              aria-current={isMoreActive ? "page" : undefined}
              aria-expanded={moreOpen}
              aria-haspopup="dialog"
              aria-label="Mais opções"
              className={cn(
                "flex min-w-0 flex-1 items-center justify-center px-0.5 py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isMoreActive || moreOpen ? "text-foreground" : "text-muted-foreground"
              )}
              onClick={() => setMoreOpen(true)}
              type="button"
            >
              <span
                className={cn(
                  "grid size-9 place-items-center rounded-full transition-colors",
                  isMoreActive || moreOpen ? "bg-white text-black" : "bg-transparent"
                )}
              >
                <MoreHorizontal size={17} />
              </span>
            </button>

            <UserAvatarButton variant="dock" />
          </div>
        </nav>
      </div>

      <Sheet onOpenChange={setMoreOpen} open={moreOpen}>
        <SheetContent
          className="rounded-t-[var(--finansee-radius-xl)] border-[var(--finansee-border)] bg-[var(--finansee-surface)] pb-[calc(1rem+env(safe-area-inset-bottom))] md:hidden"
          side="bottom"
          showCloseButton
        >
          <SheetHeader className="border-b border-[var(--finansee-border)] pb-4">
            <SheetTitle>Mais opções</SheetTitle>
          </SheetHeader>
          <div className="grid gap-1 py-4">
            {dockMoreLinks.map((link) => {
              const active = isLinkActive(pathname, link.href, link.exact);
              const Icon = link.icon;

              return (
                <Link
                  key={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-full px-4 py-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "bg-[var(--finansee-surface-elevated)] text-primary"
                      : "text-foreground hover:bg-[var(--finansee-surface-elevated)]"
                  )}
                  to={link.href}
                  onClick={() => setMoreOpen(false)}
                >
                  <Icon size={18} />
                  {link.label}
                </Link>
              );
            })}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
