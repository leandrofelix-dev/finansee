import { MetaBadge } from "@/components/moleculas/search-result-item";
import { TableCell } from "@/components/atoms/table";
import {
  patrimonyMovementTypeIcon,
  patrimonyMovementTypeLabel,
  patrimonyMovementTypeTone,
} from "@/lib/patrimony-movement-labels";
import type { MovimentoPatrimonial } from "@/types/domain";

export function PatrimonyMovementTypeBadge({ tipo }: { tipo: MovimentoPatrimonial["tipo"] }) {
  const Icon = patrimonyMovementTypeIcon(tipo);

  return (
    <MetaBadge className="inline-flex items-center gap-1" tone={patrimonyMovementTypeTone(tipo)}>
      <Icon aria-hidden className="size-3 shrink-0" />
      {patrimonyMovementTypeLabel(tipo)}
    </MetaBadge>
  );
}

export function PatrimonyMovementTypeCell({ tipo }: { tipo: MovimentoPatrimonial["tipo"] }) {
  return (
    <TableCell>
      <PatrimonyMovementTypeBadge tipo={tipo} />
    </TableCell>
  );
}
