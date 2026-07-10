import { GlobalSearchBar } from "@/components/moleculas/GlobalSearchBar";
import { NotificationBell } from "@/components/organismos/NotificationBell";
import { UserAvatarButton } from "@/components/organismos/UserAvatarButton";

export function AppHeader() {
  return (
    <header className="app-header sticky top-0 z-40 flex items-center gap-3 bg-background/80 px-4 py-3 backdrop-blur-md md:px-6">
      <GlobalSearchBar />

      <div className="ml-auto flex shrink-0 items-center gap-1">
        <NotificationBell />
        <div className="hidden md:block">
          <UserAvatarButton variant="header" />
        </div>
      </div>
    </header>
  );
}
