import { useCallback, useEffect, useState } from "react";
import { CalendarRange, Loader2, Settings2 } from "lucide-react";
import { apiFetchJson } from "@/lib/api-client";
import { notify } from "@/components/organismos/AppToast";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/input";
import { Label } from "@/components/atoms/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/atoms/popover";

export function FinancialPeriodSettingsPopover() {
  const [open, setOpen] = useState(false);
  const [startDay, setStartDay] = useState("1");
  const [periodLabel, setPeriodLabel] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadPreferences = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetchJson<{
        financialPeriodStartDay: number;
        periodLabel: string;
      }>("/api/v1/me/preferences");
      setStartDay(String(data.financialPeriodStartDay));
      setPeriodLabel(data.periodLabel);
    } catch {
      notify({ title: "Não foi possível carregar preferências financeiras.", type: "error" });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      void loadPreferences();
    }
  }, [loadPreferences, open]);

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    const toastId = "financial-preferences";
    notify({ id: toastId, title: "Salvando período financeiro...", type: "loading" });
    try {
      const data = await apiFetchJson<{
        financialPeriodStartDay: number;
        periodLabel: string;
      }>("/api/v1/me/preferences", {
        method: "PUT",
        body: { financialPeriodStartDay: Number.parseInt(startDay, 10) },
      });
      setPeriodLabel(data.periodLabel);
      notify({ id: toastId, title: "Período financeiro atualizado.", type: "success" });
      setOpen(false);
    } catch (error) {
      notify({
        id: toastId,
        title: error instanceof Error ? error.message : "Erro ao salvar preferências.",
        type: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger
        render={
          <Button
            aria-label="Configurações do período financeiro"
            className="size-8 shrink-0 px-0"
            title="Configurações"
            type="button"
            variant="secondary"
          />
        }
      >
        <Settings2 size={17} />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-4" side="bottom" sideOffset={8}>
        <div className="grid gap-1 pb-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <CalendarRange className="text-muted-foreground" size={16} />
            Período financeiro
          </div>
          <p className="m-0 text-xs leading-relaxed text-muted-foreground">
            Dia em que começa seu ciclo mensal (ex.: dia do pagamento).
          </p>
        </div>

        {loading ? (
          <div className="flex justify-center py-6">
            <Loader2 className="size-5 animate-spin text-primary" />
          </div>
        ) : (
          <form className="grid gap-4" onSubmit={handleSave}>
            <div className="grid gap-1.5">
              <Label htmlFor="header-financial-period-start">Dia de início (1–31)</Label>
              <Input
                id="header-financial-period-start"
                max={31}
                min={1}
                required
                type="number"
                value={startDay}
                onChange={(event) => setStartDay(event.target.value)}
              />
            </div>
            {periodLabel ? (
              <p className="m-0 text-xs text-muted-foreground">
                Período atual: <strong className="text-foreground">{periodLabel}</strong>
              </p>
            ) : null}
            <Button className="w-full" loading={saving} type="submit" variant="secondary">
              Salvar período
            </Button>
          </form>
        )}
      </PopoverContent>
    </Popover>
  );
}
