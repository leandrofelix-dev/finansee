import type { ReactNode } from "react";

import { X } from "lucide-react";
import { DialogBody, DialogContent } from "@/components/atoms/dialog";
import { IconButton } from "@/components/atoms/Button";

export function FormScreen({ children, onBack }: { children: ReactNode; onBack: () => void }) {
  return (
    <DialogContent
      className="flex max-h-[90vh] w-[min(100%-2rem,860px)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[860px]"
      showCloseButton={false}
    >
      <div className="flex shrink-0 items-start gap-3 border-b border-border px-6 pt-6 pb-4">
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
      <DialogBody className="grid gap-4 pt-4">{children}</DialogBody>
    </DialogContent>
  );
}
