import { GlobalSearchBar } from "@/components/moleculas/GlobalSearchBar";
import { UserAvatarButton } from "@/components/organismos/UserAvatarButton";
import { FinancialPeriodSettingsPopover } from "@/components/moleculas/FinancialPeriodSettingsPopover";
import { ThemeToggle } from "@/components/moleculas/ThemeToggle";

export function AppHeader() {
  return (
    <header className="sticky top-0 z-40 flex items-center gap-3 bg-background/80 px-4 py-3 backdrop-blur-md md:px-6">
      <GlobalSearchBar />

      <div className="flex items-center gap-2">
        <FinancialPeriodSettingsPopover />
        <ThemeToggle />
        <UserAvatarButton className="md:hidden" />
      </div>
    </header>
  );
}
