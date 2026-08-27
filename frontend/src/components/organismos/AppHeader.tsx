import { useState } from "react";
import { Eye, EyeOff, Search, X } from "lucide-react";
import { GlobalSearchBar } from "@/components/moleculas/GlobalSearchBar";
import { NotificationBell } from "@/components/organismos/NotificationBell";
import { UserAvatarButton } from "@/components/organismos/UserAvatarButton";
import { IconButton } from "@/components/atoms/Button";
import { useHideValues } from "@/hooks/useHideValues";
import { useScrolled } from "@/hooks/useScrolled";
import { authClient } from "@/lib/auth-client";
import { timeOfDayGreeting } from "@/lib/greeting";

export function AppHeader() {
  const [searchOpen, setSearchOpen] = useState(false);
  const { hidden, toggleHidden } = useHideValues();
  const { ref, scrolled } = useScrolled();
  const { data: session } = authClient.useSession();
  const rawName = session?.user?.name?.trim() ?? "";
  const firstName = rawName.split(/\s+/)[0] || "Olá";
  const greeting = timeOfDayGreeting();

  return (
    <header
      ref={ref}
      className="app-header sticky top-0 z-40 flex items-center gap-2.5 px-4 py-3 md:gap-3 md:px-6"
      data-scrolled={scrolled ? "true" : "false"}
    >
      {searchOpen ? (
        <>
          <GlobalSearchBar />
          <IconButton className="size-9" label="Fechar busca" onClick={() => setSearchOpen(false)} type="button">
            <X size={18} />
          </IconButton>
        </>
      ) : (
        <>
          <div className="flex min-w-0 items-center gap-2.5 md:order-last">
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

          <div className="ml-auto flex shrink-0 items-center gap-1">
            <IconButton className="size-9" label="Buscar" onClick={() => setSearchOpen(true)} type="button">
              <Search size={18} />
            </IconButton>
            <IconButton
              className="size-9"
              label={hidden ? "Mostrar valores" : "Ocultar valores"}
              onClick={toggleHidden}
              type="button"
            >
              {hidden ? <EyeOff size={18} /> : <Eye size={18} />}
            </IconButton>
            <NotificationBell />
          </div>
        </>
      )}
    </header>
  );
}
