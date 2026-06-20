import type { ReactNode } from "react";

import { X } from "lucide-react";
import { DialogContent } from "@/components/atoms/dialog";
import { IconButton } from "@/components/atoms/Button";

export function FormScreen({ children, onBack }: { children: ReactNode; onBack: () => void }) {
  return (
    <DialogContent
      className="max-h-[90vh] w-[min(100%-2rem,860px)] gap-0 overflow-hidden p-0 sm:max-w-[860px]"
      showCloseButton={false}
    >
      <div className="flex items-start gap-3 border-b border-border px-5 py-4">
        <div className="min-w-0 flex-1">
          <h2 className="m-0 text-base font-bold text-foreground">Dados do registro</h2>
          <span className="text-sm text-muted-foreground">preencha os campos abaixo e salve para voltar à listagem</span>
        </div>
        <IconButton
          className="size-9 shrink-0 text-foreground"
          label="Fechar"
          onClick={onBack}
          variant="secondary"
        >
          <X size={18} />
        </IconButton>
      </div>
      <div className="grid gap-4 px-5 py-4">{children}</div>
    </DialogContent>
  );
}
