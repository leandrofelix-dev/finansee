import { Link, useLocation } from "react-router-dom";
import { Plus } from "lucide-react";

import { Button } from "@/components/atoms/Button";
import { MobileOptionSheet } from "@/components/moleculas/MobileOptionSheet";
import { useMobileOptionSheet } from "@/hooks/useMobileOptionSheet";
import { isCrudListingPath, quickCreateOptions } from "@/lib/quick-create";
import { cn } from "@/lib/utils";

export function QuickCreateFab() {
  const { pathname } = useLocation();
  const { open, setOpen, sheetDrag, handleOpenChange } = useMobileOptionSheet();

  if (isCrudListingPath(pathname)) {
    return null;
  }

  return (
    <>
      <Button
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Adicionar"
        className={cn(
          "fixed z-40 size-14 shadow-lg",
          "right-4 bottom-[calc(1.25rem+env(safe-area-inset-bottom,0px))]",
          "max-md:bottom-[calc(var(--bottom-dock-height)+0.35rem)]",
          "md:right-6 md:bottom-6"
        )}
        onClick={() => setOpen(true)}
        size="icon"
        type="button"
      >
        <Plus className="size-[1.375rem]" />
      </Button>

      <MobileOptionSheet
        onOpenChange={handleOpenChange}
        open={open}
        sheetDrag={sheetDrag}
        title="O que deseja adicionar?"
      >
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {quickCreateOptions.map((option) => {
            const Icon = option.icon;

            return (
              <Link
                key={option.id}
                className={cn(
                  "flex flex-col items-center gap-2 rounded-2xl border border-border bg-card px-2 py-3 text-center transition-colors",
                  "hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                )}
                to={option.href}
                onClick={() => setOpen(false)}
              >
                <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-muted text-foreground">
                  <Icon size={20} />
                </span>
                <span className="w-full text-xs font-semibold leading-snug text-foreground">
                  {option.label}
                </span>
                <span className="line-clamp-2 w-full text-[0.7rem] leading-snug text-muted-foreground">
                  {option.description}
                </span>
              </Link>
            );
          })}
        </div>
      </MobileOptionSheet>
    </>
  );
}
