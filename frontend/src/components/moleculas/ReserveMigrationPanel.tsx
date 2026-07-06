import { useState } from "react";
import { CalendarDays } from "lucide-react";
import { Button } from "@/components/atoms/Button";
import { Card } from "@/components/atoms/card";
import { Field, StyledInput } from "@/components/moleculas/FormControls";
import { formatCurrency } from "@/lib/format";
import type { LegacyReserveMigrationItem } from "@/types/domain";

type ReserveMigrationPanelProps = {
  pending: LegacyReserveMigrationItem[];
  onMigrate: (items: Array<{ posicaoId: string; data: string }>) => Promise<void>;
};

export function ReserveMigrationPanel({ pending, onMigrate }: ReserveMigrationPanelProps) {
  const [dates, setDates] = useState<Record<string, string>>(() =>
    Object.fromEntries(pending.map((item) => [item.id, new Date().toISOString().slice(0, 10)]))
  );
  const [submitting, setSubmitting] = useState(false);

  if (!pending.length) {
    return null;
  }

  async function handleSubmit() {
    setSubmitting(true);
    try {
      await onMigrate(
        pending.map((item) => ({
          posicaoId: item.id,
          data: dates[item.id] || new Date().toISOString().slice(0, 10),
        }))
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="gap-0 border border-border p-0 ring-0">
      <div className="border-b border-border px-5 py-4">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[image:var(--finansee-gradient)] text-white">
            <CalendarDays size={18} />
          </span>
          <div className="grid gap-1">
            <h2 className="m-0 text-base font-bold text-foreground">Migrar saldo atual da reserva</h2>
            <p className="m-0 text-sm text-muted-foreground">
              Informe quando você fez cada aporte para montar o histórico da evolução.
            </p>
          </div>
        </div>
      </div>
      <div className="grid gap-4 px-5 py-4">
        {pending.map((item) => (
          <div
            className="grid gap-3 rounded-[var(--finansee-radius-lg)] border border-border bg-[var(--finansee-surface-elevated)] p-4 sm:grid-cols-[1fr_180px]"
            key={item.id}
          >
            <div>
              <div className="font-medium text-foreground">{item.descricao}</div>
              <div className="mt-1 text-sm text-muted-foreground">{formatCurrency(item.valor)}</div>
            </div>
            <Field label="Data do aporte">
              <StyledInput
                onChange={(event) =>
                  setDates((current) => ({
                    ...current,
                    [item.id]: event.target.value,
                  }))
                }
                required
                type="date"
                value={dates[item.id] ?? ""}
              />
            </Field>
          </div>
        ))}
        <Button disabled={submitting} onClick={() => void handleSubmit()} type="button">
          Registrar histórico inicial
        </Button>
      </div>
    </Card>
  );
}
