import { useEffect, useState } from "react";
import { Eye, EyeOff, Search, X } from "lucide-react";
import { useLocation } from "react-router-dom";
import { GlobalSearchBar } from "@/components/moleculas/GlobalSearchBar";
import { NotificationBell } from "@/components/organismos/NotificationBell";
import { UserAvatarButton } from "@/components/organismos/UserAvatarButton";
import { IconButton } from "@/components/atoms/Button";
import { useHideValues } from "@/hooks/useHideValues";
import { useScrolled } from "@/hooks/useScrolled";
import { useApiDiscovery } from "@/context/ApiDiscoveryContext";
import { authClient } from "@/lib/auth-client";
import { isDemoLocation } from "@/lib/demo-session";
import { timeOfDayGreeting } from "@/lib/greeting";
import { cn } from "@/lib/utils";

function isDashboardPath(pathname: string) {
  return pathname === "/" || pathname === "/charts";
}

export function AppHeader() {
  const [searchOpen, setSearchOpen] = useState(false);
  const { pathname } = useLocation();
  const showHideValues = isDashboardPath(pathname);
  const { hidden, toggleHidden } = useHideValues();
  const { ref, scrolled } = useScrolled();
  const { data: session } = authClient.useSession();
  const { user: demoUser } = useApiDiscovery();
  const rawName = (isDemoLocation() ? demoUser?.name : session?.user?.name)?.trim() ?? "";
  const firstName = rawName.split(/\s+/)[0] || "Olá";
  const greeting = timeOfDayGreeting();

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        setSearchOpen(true);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <header
      ref={ref}
      className="app-header sticky top-0 z-40 flex items-center gap-2.5 px-4 py-3 md:gap-3 md:px-6"
      data-scrolled={scrolled ? "true" : "false"}
    >
      <div className={cn("flex min-w-0 items-center gap-2.5 md:hidden", searchOpen && "hidden")}>
        <UserAvatarButton variant="header" />
        {rawName ? (
          <div className="min-w-0">
            <p className="truncate text-[0.6875rem] font-medium leading-tight text-muted-foreground">
              {greeting}
            </p>
            <p className="truncate text-[0.9375rem] font-semibold leading-tight tracking-tight text-foreground">
              {firstName}
            </p>
          </div>
        ) : (
          <span className="truncate text-[0.9375rem] font-semibold tracking-tight text-foreground">
            {greeting}
          </span>
        )}
      </div>

      <div className={cn("min-w-0 flex-1", !searchOpen && "max-md:hidden")}>
        <GlobalSearchBar autoFocus={searchOpen} />
      </div>

      {searchOpen ? (
        <IconButton
          className="size-9 md:hidden"
          label="Fechar busca"
          onClick={() => setSearchOpen(false)}
          type="button"
        >
          <X size={18} />
        </IconButton>
      ) : (
        <div className="ml-auto flex shrink-0 items-center gap-1 md:ml-0">
          <IconButton
            className="size-9 md:hidden"
            label="Buscar"
            onClick={() => setSearchOpen(true)}
            type="button"
          >
            <Search size={18} />
          </IconButton>
          {showHideValues ? (
            <IconButton
              className="size-9"
              label={hidden ? "Mostrar valores" : "Ocultar valores"}
              onClick={toggleHidden}
              type="button"
            >
              {hidden ? <EyeOff size={18} /> : <Eye size={18} />}
            </IconButton>
          ) : null}
          <NotificationBell />
          <UserAvatarButton className="hidden md:grid" variant="header" />
        </div>
      )}
    </header>
  );
}
