import { useCallback, useEffect, useState } from "react";
import { CalendarRange, Loader2, PiggyBank } from "lucide-react";
import { apiFetchJson } from "@/lib/api-client";
import { notify } from "@/components/organismos/AppToast";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/input";
import { Label } from "@/components/atoms/label";
import styles from "@/pages/ProfilePage.module.css";

type PreferencesPayload = {
  financialPeriodStartDay: number;
  emergencyReserveTargetMonths: number;
  emergencyReserveMarginPercent: number;
  periodLabel: string;
};

type ProfileFinancialPreferencesFormProps = {
  onSaved?: () => void;
};

export function ProfileFinancialPreferencesForm({ onSaved }: ProfileFinancialPreferencesFormProps) {
  const [startDay, setStartDay] = useState("1");
  const [periodLabel, setPeriodLabel] = useState("");
  const [targetMonths, setTargetMonths] = useState("3");
  const [marginPercent, setMarginPercent] = useState("20");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadPreferences = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetchJson<PreferencesPayload>("/api/v1/me/preferences");
      setStartDay(String(data.financialPeriodStartDay));
      setPeriodLabel(data.periodLabel);
      setTargetMonths(String(data.emergencyReserveTargetMonths));
      setMarginPercent(String(data.emergencyReserveMarginPercent));
    } catch {
      notify({ title: "Não foi possível carregar preferências financeiras.", type: "error" });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPreferences();
  }, [loadPreferences]);

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    const toastId = "profile-financial-preferences";
    notify({ id: toastId, title: "Salvando preferências...", type: "loading" });
    try {
      const data = await apiFetchJson<PreferencesPayload>("/api/v1/me/preferences", {
        method: "PUT",
        body: {
          financialPeriodStartDay: Number.parseInt(startDay, 10),
          emergencyReserveTargetMonths: Number.parseInt(targetMonths, 10),
          emergencyReserveMarginPercent: Number.parseInt(marginPercent, 10),
        },
      });
      setStartDay(String(data.financialPeriodStartDay));
      setPeriodLabel(data.periodLabel);
      setTargetMonths(String(data.emergencyReserveTargetMonths));
      setMarginPercent(String(data.emergencyReserveMarginPercent));
      notify({ id: toastId, title: "Preferências atualizadas.", type: "success" });
      onSaved?.();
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

  if (loading) {
    return (
      <div className="flex justify-center py-10">
        <Loader2 className="size-5 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <form className="grid gap-5" onSubmit={handleSave}>
      <div className={styles.settingsGrid}>
        <section aria-labelledby="profile-preferences-title" className={styles.sectionCard}>
          <div className={styles.sectionHeader}>
            <div className={styles.sectionIcon}>
              <CalendarRange size={18} />
            </div>
            <h2 className={styles.sectionTitle} id="profile-preferences-title">
              Período financeiro
            </h2>
          </div>
          <div className={styles.sectionBody}>
            <div className="grid gap-4">
              <div className="grid gap-1.5">
                <Label htmlFor="profile-financial-period-start">Dia de início (1–31)</Label>
                <Input
                  id="profile-financial-period-start"
                  max={31}
                  min={1}
                  required
                  type="number"
                  value={startDay}
                  onChange={(event) => setStartDay(event.target.value)}
                />
              </div>
              <p className="m-0 min-h-4 text-xs text-muted-foreground">
                {periodLabel ? (
                  <>
                    Período atual: <strong className="text-foreground">{periodLabel}</strong>
                  </>
                ) : null}
              </p>
            </div>
          </div>
        </section>

        <section aria-labelledby="profile-reserve-target-title" className={styles.sectionCard}>
          <div className={styles.sectionHeader}>
            <div className={styles.sectionIcon}>
              <PiggyBank size={18} />
            </div>
            <h2 className={styles.sectionTitle} id="profile-reserve-target-title">
              Meta da reserva
            </h2>
          </div>
          <div className={styles.sectionBody}>
            <div className="grid gap-4">
              <div className="grid gap-1.5">
                <Label htmlFor="profile-emergency-reserve-months">Meses de reserva (1–36)</Label>
                <Input
                  id="profile-emergency-reserve-months"
                  max={36}
                  min={1}
                  required
                  type="number"
                  value={targetMonths}
                  onChange={(event) => setTargetMonths(event.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="profile-emergency-reserve-margin">Margem de variação (%)</Label>
                <Input
                  id="profile-emergency-reserve-margin"
                  max={100}
                  min={0}
                  required
                  type="number"
                  value={marginPercent}
                  onChange={(event) => setMarginPercent(event.target.value)}
                />
              </div>
            </div>
          </div>
        </section>
      </div>

      <div className="flex justify-end">
        <Button loading={saving} type="submit">
          Salvar preferências
        </Button>
      </div>
    </form>
  );
}
