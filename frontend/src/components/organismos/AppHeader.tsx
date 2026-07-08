import { GlobalSearchBar } from "@/components/moleculas/GlobalSearchBar";
import { UserAvatarButton } from "@/components/organismos/UserAvatarButton";

export function AppHeader() {
  return (
    <header className="sticky top-0 z-40 flex items-center gap-3 bg-background/80 px-4 py-3 backdrop-blur-md md:px-6">
      <GlobalSearchBar />

      <div className="ml-auto hidden shrink-0 items-center md:flex">
        <UserAvatarButton variant="header" />
      </div>
    </header>
  );
}
