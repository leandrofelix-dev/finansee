import type { ReactNode } from "react";
import { Leaf } from "lucide-react";

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="mb-6 flex items-center gap-2 text-foreground">
        <div className="grid size-9 place-items-center rounded-md bg-primary text-primary-foreground shadow-sm">
          <Leaf size={18} />
        </div>
        <span className="text-lg font-bold tracking-tight">Finanças</span>
      </div>
      {children}
    </div>
  );
}
