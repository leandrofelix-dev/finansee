import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { PiggyBank, Repeat, TrendingUp } from "lucide-react";
import { apiFetchJson } from "@/lib/api-client";
import { notify } from "@/components/organismos/AppToast";
import { AmountDisplay } from "@/components/moleculas/AmountDisplay";
import { DashboardSectionTitle } from "@/components/moleculas/DashboardSectionTitle";
import { MoneyInput } from "@/components/moleculas/FormControls";
import { cn } from "@/lib/utils";
import type { Advice } from "@/types/domain";
import dashboardStyles from "@/components/organismos/dashboard/dashboard.module.css";
import styles from "./MonthlyPatrimonyAporteCard.module.css";

type PreferencesPayload = {
  plannedMonthlyContribution: number;
  plannedReserveContribution: number;
};

function numberFromInput(value: string) {
  const parsed = Number.parseFloat(value.replace(",", "."));
  return Number.isFinite(parsed) ? parsed : 0;
}

function moneyString(value: number) {
  return Number.isFinite(value) ? String(value) : "";
}

export function MonthlyPatrimonyAporteCard() {
  const [monthlyTotal, setMonthlyTotal] = useState(0);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const skipSaveRef = useRef(true);
  const reserveComplete = remaining != null && remaining <= 0;
  const monthsUntilComplete =
    remaining != null && remaining > 0 && monthlyTotal > 0 ? Math.ceil(remaining / monthlyTotal) : null;

  useEffect(() => {
    void Promise.all([
      apiFetchJson<PreferencesPayload>("/api/v1/me/preferences"),
      apiFetchJson<Advice>("/api/v1/dashboard").catch(() => null),
    ])
      .then(([preferences, dashboard]) => {
        setMonthlyTotal(
          Math.max(0, preferences.plannedReserveContribution ?? 0) +
            Math.max(0, preferences.plannedMonthlyContribution ?? 0)
        );
        setRemaining(dashboard?.totais.metaReservaFaltante ?? null);
        skipSaveRef.current = true;
        setReady(true);
      })
      .catch(() => {
        notify({ title: "Não foi possível carregar os aportes mensais.", type: "error" });
      });
  }, []);

  useEffect(() => {
    if (!ready) {
      return;
    }

    if (skipSaveRef.current) {
      skipSaveRef.current = false;
      return;
    }

    const handle = window.setTimeout(() => {
      void (async () => {
        try {
          await apiFetchJson<PreferencesPayload>("/api/v1/me/preferences", {
            method: "PUT",
            body: {
              plannedReserveContribution: 0,
              plannedMonthlyContribution: monthlyTotal,
            },
          });
        } catch (error) {
          notify({
            title: error instanceof Error ? error.message : "Não foi possível salvar o aporte mensal.",
            type: "error",
          });
        }
      })();
    }, 450);

    return () => window.clearTimeout(handle);
  }, [monthlyTotal, ready]);

  return (
    <section className={dashboardStyles.card}>
      <div className={cn(dashboardStyles.cardHeader, dashboardStyles.cardHeaderWithFilters)}>
        <div className={dashboardStyles.cardHeaderMain}>
          <DashboardSectionTitle as="h2" className={dashboardStyles.cardTitle} icon={Repeat}>
            Quanto guardar por mês
          </DashboardSectionTitle>
          <span className={dashboardStyles.cardMeta}>Sai da conta · entra na sobra · não é gasto fixo</span>
        </div>
        <AmountDisplay className={styles.headerAmount} value={monthlyTotal} />
      </div>
      <div className={cn(dashboardStyles.cardBody, "grid gap-4")}>
        <MoneyInput
          aria-label="Aporte mensal planejado"
          onChange={(event) => setMonthlyTotal(numberFromInput(event.target.value))}
          value={moneyString(monthlyTotal)}
        />

        <div className={styles.destinations}>
          <div className={styles.destination} data-active={remaining != null && !reserveComplete}>
            <div className={styles.destinationHead}>
              <span className={styles.destinationIcon}>
                <PiggyBank aria-hidden size={15} />
              </span>
              <p className={styles.destinationTitle}>Reserva</p>
            </div>
            <p className={styles.destinationHint}>
              {reserveComplete
                ? "Meta atingida. Nada deste aporte entra mais na reserva."
                : remaining != null
                  ? monthsUntilComplete
                    ? `Faltam ${monthsUntilComplete} ${monthsUntilComplete === 1 ? "mês" : "meses"} para completar. Até lá, o valor vai só para cá.`
                    : "Até completar a meta, o valor vai só para cá."
                  : "Até completar a meta, o valor vai só para cá."}
            </p>
          </div>
          <div className={styles.destination} data-active={reserveComplete}>
            <div className={styles.destinationHead}>
              <span className={styles.destinationIcon}>
                <TrendingUp aria-hidden size={15} />
              </span>
              <p className={styles.destinationTitle}>Investimentos</p>
            </div>
            <p className={styles.destinationHint}>
              {reserveComplete ? (
                <>
                  A reserva está completa. Este aporte alimenta o{" "}
                  <Link to="/retirement">Coast FIRE</Link>.
                </>
              ) : (
                "Só começa a receber depois que a reserva estiver completa."
              )}
            </p>
          </div>
        </div>
        <div className={styles.total}>
          <p className={styles.totalHint}>
            {monthlyTotal > 0
              ? reserveComplete
                ? "Este mês o valor sai da conta e vai para investimentos."
                : "Este mês o valor sai da conta e vai para a reserva de emergência."
              : "Defina quanto guardar. A sobra do mês passa a descontar esse valor."}
          </p>
        </div>
      </div>
    </section>
  );
}
