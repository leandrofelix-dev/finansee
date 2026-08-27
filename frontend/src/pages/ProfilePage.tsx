import { useEffect, useMemo, useState } from "react";
import {
  CalendarRange,
  Camera,
  HeartPulse,
  Moon,
  PiggyBank,
  Settings2,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { apiUpload } from "@/lib/api-client";
import { useApiDiscovery } from "@/context/ApiDiscoveryContext";
import { notify } from "@/components/organismos/AppToast";
import { computeFinanceScore } from "@/components/organismos/dashboard/FinanceScore";
import { Button } from "@/components/atoms/Button";
import { Card, CardContent } from "@/components/atoms/card";
import { Input } from "@/components/atoms/input";
import { Skeleton } from "@/components/atoms/Skeleton";
import { DashboardSectionTitle } from "@/components/moleculas/DashboardSectionTitle";
import { ProfileFinancialPreferencesForm } from "@/components/moleculas/ProfileFinancialPreferencesForm";
import { AccentColorPicker } from "@/components/moleculas/AccentColorPicker";
import { ThemeToggle } from "@/components/moleculas/ThemeToggle";
import { PageHeader } from "@/components/moleculas/PageHeader";
import { ProfilePageSkeleton } from "@/components/moleculas/PageSkeletons";
import { LogoutButton } from "@/components/organismos/UserAvatarButton";
import { fetchResource } from "@/lib/hateoas-helpers";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Advice } from "@/types/domain";
import { UserAvatar } from "@/components/atoms/UserAvatar";
import dashboardStyles from "@/components/organismos/dashboard/dashboard.module.css";
import styles from "./ProfilePage.module.css";

function amountToneClass(amount: number) {
  if (amount > 0) return "amount-positive";
  if (amount < 0) return "amount-negative";
  return "amount-neutral";
}

function MetricTile({
  icon: Icon,
  label,
  loading,
  progress,
  variant = "plain",
  value,
  valueClassName,
}: {
  icon: LucideIcon;
  label: string;
  loading?: boolean;
  progress?: number;
  variant?: "plain" | "brand" | "emphasis";
  value: string;
  valueClassName?: string;
}) {
  if (loading) {
    return <Skeleton className="min-h-[88px] rounded-[var(--finansee-radius-lg)]" />;
  }

  const isTinted = variant === "brand" || variant === "emphasis";

  return (
    <Card
      className={cn(
        styles.metricCard,
        isTinted && dashboardStyles.projectionCard,
        variant === "emphasis" &&
          valueClassName === "amount-negative" &&
          dashboardStyles.projectionCardNegative
      )}
    >
      <CardContent className={styles.metricCardContent}>
        <DashboardSectionTitle className={styles.metricLabel} icon={Icon} iconSize={14}>
          {label}
        </DashboardSectionTitle>

        <div className={cn(styles.metricValue, valueClassName)}>{value}</div>

        {typeof progress === "number" ? (
          <div
            aria-label={`Saúde financeira: ${Math.round(progress)}%`}
            aria-valuemax={100}
            aria-valuemin={0}
            aria-valuenow={Math.round(progress)}
            className={dashboardStyles.reserveTargetTrack}
            role="progressbar"
          >
            <div
              className={cn(dashboardStyles.reserveTargetFill, "finansee-progress-fill")}
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
        ) : null}
      </CardContent>
    </Card>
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

  const balance = totals?.saldoAtual ?? 0;
  const projected = totals?.saldoFimMes ?? 0;

  return (
    <section aria-label="Resumo financeiro" className={styles.metricsGrid}>
      <MetricTile
        icon={Wallet}
        label="Saldo atual"
        loading={loading}
        value={formatCurrency(balance)}
        valueClassName={amountToneClass(balance)}
      />
      <MetricTile
        icon={PiggyBank}
        label="Reserva de emergência"
        loading={loading}
        variant="brand"
        value={formatCurrency(totals?.reservaEmergencia ?? 0)}
      />
      <MetricTile
        icon={TrendingUp}
        label={projected < 0 ? "Déficit previsto no período" : "Projeção fim do mês"}
        loading={loading}
        variant="emphasis"
        value={formatCurrency(projected)}
        valueClassName={amountToneClass(projected)}
      />
      <MetricTile
        icon={HeartPulse}
        label={`Saúde financeira · ${financeScore.label}`}
        loading={loading}
        progress={financeScore.score}
        value={`${financeScore.score}/100`}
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
    <div className="mx-auto grid w-full max-w-5xl gap-10">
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

      <section aria-label="Resumo financeiro" className={styles.profileSection}>
        <ProfileMetrics advice={advice} loading={metricsLoading} />
      </section>

      <section
        aria-labelledby="profile-settings-title"
        className={cn(styles.profileSection, styles.profileSectionDivided)}
      >
        <header className={styles.profileSectionHeader}>
          <div className={styles.profileSectionIcon}>
            <Settings2 aria-hidden size={18} />
          </div>
          <div className={styles.profileSectionHeading}>
            <p className={styles.profileSectionEyebrow}>Configurações</p>
            <h2 className={styles.profileSectionTitle} id="profile-settings-title">
              Preferências
            </h2>
            <p className={styles.profileSectionDescription}>
              Ciclo financeiro, meta da reserva e aparência.
            </p>
          </div>
        </header>
        <ProfileFinancialPreferencesForm
          currentReserve={advice?.totais?.reservaEmergencia ?? 0}
          essentialFixed={advice?.totais?.metaReservaFixosEssenciais ?? 0}
          reserveDataLoading={metricsLoading}
          leftColumnExtra={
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
                <div className="grid gap-6">
                  <ThemeToggle variant="settings" />
                  <AccentColorPicker />
                </div>
              </div>
            </section>
          }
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
      </section>
    </div>
  );
}
