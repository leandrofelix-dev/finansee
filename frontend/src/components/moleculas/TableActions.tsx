import { SquarePen, Trash2 } from "lucide-react";
import { IconButton } from "@/components/atoms/Button";
import { cn } from "@/lib/utils";

const actionButtonBase = "size-7 rounded-sm text-white hover:text-white focus-visible:text-white";

export function TableActions({
  onDelete,
  onEdit,
}: {
  onDelete?: () => void;
  onEdit?: () => void;
}) {
  return (
    <div className="flex flex-nowrap items-center justify-end gap-3">
      {onEdit ? (
        <IconButton
          className={cn(
            actionButtonBase,
            "border-0 bg-blue-400 hover:bg-blue-500 focus-visible:ring-blue-200 dark:bg-blue-500 dark:hover:bg-blue-600"
          )}
          label="Editar"
          onClick={onEdit}
          variant="secondary"
        >
          <SquarePen size={14} strokeWidth={2} />
        </IconButton>
      ) : null}
      {onDelete ? (
        <IconButton
          className={cn(
            actionButtonBase,
            "border-0 bg-red-400 hover:bg-red-500 focus-visible:ring-red-200 dark:bg-red-500 dark:hover:bg-red-600"
          )}
          label="Excluir"
          onClick={onDelete}
          variant="secondary"
        >
          <Trash2 size={14} />
        </IconButton>
      ) : null}
    </div>
  );
}
