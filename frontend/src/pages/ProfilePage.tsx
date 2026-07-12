import { useEffect, useMemo, useState } from "react";
import { CalendarRange, Camera, Moon } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { apiUpload } from "@/lib/api-client";
import { useApiDiscovery } from "@/context/ApiDiscoveryContext";
import { notify } from "@/components/organismos/AppToast";
import { computeFinanceScore } from "@/components/organismos/dashboard/FinanceScore";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/input";
import { Skeleton } from "@/components/atoms/Skeleton";
import { ProfileFinancialPreferencesForm } from "@/components/moleculas/ProfileFinancialPreferencesForm";
import { ThemeToggle } from "@/components/moleculas/ThemeToggle";
import { PageHeader } from "@/components/moleculas/PageHeader";
import { ProfilePageSkeleton } from "@/components/moleculas/PageSkeletons";
import { LogoutButton } from "@/components/organismos/UserAvatarButton";
import { fetchResource } from "@/lib/hateoas-helpers";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Advice } from "@/types/domain";
import { UserAvatar } from "@/components/atoms/UserAvatar";
import styles from "./ProfilePage.module.css";

function MetricTile({
  hint,
  label,
  loading,
  tone = "default",
  value,
}: {
  hint?: string;
  label: string;
  loading?: boolean;
  tone?: "default" | "positive" | "negative";
  value: string;
}) {
  if (loading) {
    return <Skeleton className="min-h-[108px] rounded-[var(--finansee-radius-lg)]" />;
  }

  return (
    <article className={styles.metricCard}>
      <div className={styles.metricLabel}>{label}</div>
      <div
        className={cn(
          styles.metricValue,
          tone === "positive" && "amount-positive",
          tone === "negative" && "amount-negative"
        )}
      >
        {value}
      </div>
      {hint ? <div className={styles.metricHint}>{hint}</div> : null}
    </article>
  );
}

function ProfileMetrics({ advice, loading }: { advice: Advice | null; loading: boolean }) {
  const totals = advice?.totais;
  const financeScore = useMemo(() => {
    if (!advice) return { score: 0, label: "—", hint: "", topics: [] };
    return computeFinanceScore({
      availableForMisc: totals?.disponivelDiversos ?? 0,
      committedOutflows:
        (totals?.fixosProjetados ?? 0) +
        (totals?.faturasProjetadas ?? 0) +
        (totals?.parcelamentosProjetados ?? 0) +
        (totals?.dividasProjetadas ?? 0),
      daysRemaining: advice.diasRestantes ?? 1,
      miscSpentToDate: totals?.diversosGastosAteHoje ?? 0,
      periodDays: advice.diasPeriodo ?? advice.diasRestantes ?? 1,
      projected: totals?.saldoFimMes ?? 0,
      reserveAmount: totals?.reservaEmergencia ?? 0,
      reserveTargetAmount: totals?.metaReservaValor ?? null,
      spendableIncome: totals?.rendaDisponivel ?? 0,
    });
  }, [
    advice,
    totals?.disponivelDiversos,
    totals?.diversosGastosAteHoje,
    totals?.dividasProjetadas,
    totals?.faturasProjetadas,
    totals?.fixosProjetados,
    totals?.metaReservaValor,
    totals?.parcelamentosProjetados,
    totals?.rendaDisponivel,
    totals?.reservaEmergencia,
    totals?.saldoFimMes,
  ]);

  const projected = totals?.saldoFimMes ?? 0;

  return (
    <section aria-label="Resumo financeiro" className={styles.metricsGrid}>
      <MetricTile
        hint={advice ? `${advice.diasRestantes} dias restantes no período` : undefined}
        label="Saldo atual"
        loading={loading}
        tone={(totals?.saldoAtual ?? 0) >= 0 ? "positive" : "negative"}
        value={formatCurrency(totals?.saldoAtual ?? 0)}
      />
      <MetricTile
        hint={
          (totals?.outrosInvestimentos ?? 0) > 0
            ? `+ ${formatCurrency(totals?.outrosInvestimentos ?? 0)} em outros investimentos`
            : "Valor manual cadastrado"
        }
        label="Reserva de emergência"
        loading={loading}
        value={formatCurrency(totals?.reservaEmergencia ?? 0)}
      />
      <MetricTile
        hint="Considerando gastos previstos"
        label="Projeção fim do mês"
        loading={loading}
        tone={projected >= 0 ? "positive" : "negative"}
        value={formatCurrency(projected)}
      />
      <MetricTile
        hint={loading ? undefined : financeScore.hint}
        label={`Saúde financeira · ${financeScore.label}`}
        loading={loading}
        value={`${financeScore.score}%`}
      />
    </section>
  );
}

function ProfileHero({
  advice,
  metricsLoading,
  user,
}: {
  advice: Advice | null;
  metricsLoading: boolean;
  user: { name: string; email: string; image?: string | null };
}) {
  const [name, setName] = useState(user.name || "");
  const [avatar, setAvatar] = useState(user.image || "");
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    setName(user.name || "");
    setAvatar(user.image || "");
  }, [user.image, user.name]);

  const isDirty =
    name.trim() !== (user.name || "").trim() || avatar !== (user.image || "");

  const handleUpdate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      notify({ title: "O nome não pode ficar vazio.", type: "error" });
      return;
    }

    setUpdating(true);
    const toastId = "profile-update";
    notify({ id: toastId, title: "Salvando perfil...", type: "loading" });

    try {
      await authClient.updateUser(
        { name: name.trim(), image: avatar || undefined },
        {
          onSuccess: () => {
            notify({ id: toastId, title: "Perfil atualizado com sucesso!", type: "success" });
          },
          onError: (ctx) => {
            notify({
              id: toastId,
              title: ctx.error.message || "Erro ao atualizar perfil.",
              type: "error",
            });
          },
        }
      );
    } catch (error: unknown) {
      notify({
        id: toastId,
        title: error instanceof Error ? error.message : "Erro ao atualizar perfil.",
        type: "error",
      });
    } finally {
      setUpdating(false);
    }
  };

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const toastId = "profile-upload";
    notify({ id: toastId, title: "Enviando foto...", type: "loading" });

    try {
      const url = await apiUpload(file);
      setAvatar(url);
      notify({
        id: toastId,
        title: "Foto carregada. Salve para aplicar.",
        type: "success",
      });
    } catch (error: unknown) {
      notify({
        id: toastId,
        title: error instanceof Error ? error.message : "Erro no upload",
        type: "error",
      });
    } finally {
      event.target.value = "";
    }
  };

  return (
    <section className={styles.hero}>
      <form onSubmit={handleUpdate}>
        <div className={styles.heroInner}>
          <div className={styles.heroProfile}>
            <div className={styles.heroAvatarEdit}>
              <input
                accept="image/*"
                aria-label="Enviar nova foto de perfil"
                className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
                disabled={updating}
                type="file"
                onChange={handleAvatarUpload}
              />
              <UserAvatar
                alt={name}
                className={styles.avatar}
                fallbackClassName={styles.avatarFallback}
                image={avatar}
                name={name}
              />
              <div aria-hidden className={styles.avatarUploadOverlay}>
                <Camera className="text-white" size={22} />
              </div>
            </div>

            <div className={styles.heroText}>
              <Input
                aria-label="Nome"
                className={styles.heroNameInput}
                disabled={updating}
                id="profile-name"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
              <p className={styles.heroEmail}>{user.email}</p>
              <div className={styles.heroMeta}>
                {advice?.periodo?.rotulo ? (
                  <span className={styles.periodBadge}>
                    <CalendarRange size={13} />
                    {advice.periodo.rotulo}
                  </span>
                ) : null}
                {!metricsLoading && advice ? (
                  <span className={styles.periodBadge}>{advice.diasRestantes} dias no período</span>
                ) : null}
              </div>
            </div>
          </div>

          <div className={styles.heroActions}>
            {isDirty ? (
              <Button loading={updating} size="sm" type="submit">
                Salvar
              </Button>
            ) : null}
            <LogoutButton />
          </div>
        </div>
      </form>
    </section>
  );
}

export function ProfilePage() {
  const { data: session, isPending } = authClient.useSession();
  const { links } = useApiDiscovery();
  const [advice, setAdvice] = useState<Advice | null>(null);
  const [metricsLoading, setMetricsLoading] = useState(true);

  useEffect(() => {
    const dashboardLink = links?.dashboard;
    if (!dashboardLink) {
      setMetricsLoading(false);
      return;
    }

    setMetricsLoading(true);
    void fetchResource<Advice>(dashboardLink)
      .then((response) => setAdvice(response?.data ?? null))
      .catch(() => setAdvice(null))
      .finally(() => setMetricsLoading(false));
  }, [links]);

  if (isPending) {
    return <ProfilePageSkeleton />;
  }

  if (!session?.user) return null;

  return (
    <div className="mx-auto grid w-full max-w-5xl gap-6">
      <PageHeader
        description="Suas informações de conta e um panorama rápido das finanças."
        eyebrow="Conta"
        title="Perfil"
      />

      <ProfileHero
        advice={advice}
        metricsLoading={metricsLoading}
        user={session.user}
      />

      <ProfileMetrics advice={advice} loading={metricsLoading} />

      <ProfileFinancialPreferencesForm
        onSaved={() => {
          const dashboardLink = links?.dashboard;
          if (!dashboardLink) return;
          setMetricsLoading(true);
          void fetchResource<Advice>(dashboardLink)
            .then((response) => setAdvice(response?.data ?? null))
            .catch(() => setAdvice(null))
            .finally(() => setMetricsLoading(false));
        }}
      />

      <section aria-labelledby="profile-appearance-title" className={styles.sectionCard}>
        <div className={styles.sectionHeader}>
          <div className={styles.sectionIcon}>
            <Moon size={18} />
          </div>
          <h2 className={styles.sectionTitle} id="profile-appearance-title">
            Aparência
          </h2>
        </div>
        <div className={styles.sectionBody}>
          <ThemeToggle variant="settings" />
        </div>
      </section>
    </div>
  );
}
