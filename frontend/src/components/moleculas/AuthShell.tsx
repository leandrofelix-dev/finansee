import type { ReactNode } from "react";
import { FinanseeLogo } from "@/components/atoms/FinanseeLogo";

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4 pt-[max(1rem,env(safe-area-inset-top,0px))] pb-[max(1rem,env(safe-area-inset-bottom,0px))]">
      <div className="mb-8">
        <FinanseeLogo size="lg" />
        <p className="mt-2 text-center text-sm text-muted-foreground">
          Onde o dinheiro encontra decisões inteligentes
        </p>
      </div>
      {children}
    </div>
  );
}
