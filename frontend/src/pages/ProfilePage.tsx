import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarRange,
  Camera,
  Loader2,
  LogOut,
  PiggyBank,
  TrendingDown,
  TrendingUp,
  User,
  Wallet,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { apiFetchJson, apiUpload, resolveAssetUrl } from "@/lib/api-client";
import { useApiDiscovery } from "@/context/ApiDiscoveryContext";
import { notify } from "@/components/organismos/AppToast";
import { computeFinanceScore } from "@/components/organismos/dashboard/FinanceScore";
import { Button, IconButton } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/input";
import { Label } from "@/components/atoms/label";
import { PageHeader } from "@/components/moleculas/PageHeader";
import { fetchResource } from "@/lib/hateoas-helpers";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Advice } from "@/types/domain";
import styles from "./ProfilePage.module.css";

function ProfileAvatar({
  name,
  image,
  size = "hero",
}: {
  name: string;
  image?: string | null;
  size?: "hero" | "form";
}) {
  const initial = name?.charAt(0).toUpperCase() || "?";

  if (image) {
    return (
      <img
        alt={name}
        className={size === "hero" ? styles.avatar : undefined}
        src={resolveAssetUrl(image)}
        style={size === "form" ? { width: 72, height: 72, borderRadius: "9999px", objectFit: "cover" } : undefined}
      />
    );
  }

  return (
    <div className={size === "hero" ? styles.avatarFallback : styles.avatarFallback} style={size === "form" ? { width: 72, height: 72, fontSize: "1.5rem" } : undefined}>
      {initial}
    </div>
  );
}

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
    return <div className={cn(styles.metricCard, styles.skeleton)} style={{ minHeight: 108 }} />;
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
    if (!advice) return { score: 0, label: "—", hint: "" };
    return computeFinanceScore(
      advice.alocacoesCategorias.map((item) => item.uso),
      totals?.saldoAtual ?? 0
    );
  }, [advice, totals?.saldoAtual]);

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

function ProfileEditForm({ user }: { user: { name: string; email: string; image?: string | null } }) {
  const [name, setName] = useState(user.name || "");
  const [avatar, setAvatar] = useState(user.image || "");
  const [updating, setUpdating] = useState(false);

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
        { name, image: avatar || undefined },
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

  return (
    <section className={styles.sectionCard}>
      <div className={styles.sectionHeader}>
        <span className={styles.sectionIcon}>
          <User size={18} />
        </span>
        <div>
          <h2 className={styles.sectionTitle}>Dados pessoais</h2>
          <p className={styles.sectionDescription}>Nome e foto usados no app</p>
        </div>
      </div>
      <div className={styles.sectionBody}>
        <form className="grid gap-5" onSubmit={handleUpdate}>
          <div className={styles.avatarUpload}>
            <div className={styles.avatarUploadPreview}>
              <input
                accept="image/*"
                className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
                disabled={updating}
                type="file"
                onChange={async (event) => {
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
                  }
                }}
              />
              <ProfileAvatar image={avatar} name={name} size="form" />
              <div className={styles.avatarUploadOverlay}>
                <Camera className="text-white" size={22} />
              </div>
            </div>
            <div className="min-w-0 text-sm text-muted-foreground">
              <p className="m-0 font-medium text-foreground">Foto de perfil</p>
              <p className="mt-1 m-0">Clique na imagem para enviar uma nova foto.</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="profile-name">Nome</Label>
              <Input id="profile-name" required value={name} onChange={(event) => setName(event.target.value)} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="profile-email">E-mail</Label>
              <Input
                className="cursor-not-allowed bg-muted text-muted-foreground"
                disabled
                id="profile-email"
                type="email"
                value={user.email}
              />
            </div>
          </div>

          <Button loading={updating} type="submit">
            Salvar alterações
          </Button>
        </form>
      </div>
    </section>
  );
}

function FinancialPreferencesCard() {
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
    void loadPreferences();
  }, [loadPreferences]);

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
    <section className={styles.sectionCard}>
      <div className={styles.sectionHeader}>
        <span className={styles.sectionIcon}>
          <CalendarRange size={18} />
        </span>
        <div>
          <h2 className={styles.sectionTitle}>Período financeiro</h2>
          <p className={styles.sectionDescription}>
            Dia em que começa seu ciclo mensal (ex.: dia do pagamento).
          </p>
        </div>
      </div>
      <div className={styles.sectionBody}>
        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="size-6 animate-spin text-primary" />
          </div>
        ) : (
          <form className="grid gap-4" onSubmit={handleSave}>
            <div className="grid gap-1.5">
              <Label htmlFor="financial-period-start">Dia de início (1–31)</Label>
              <Input
                id="financial-period-start"
                max={31}
                min={1}
                required
                type="number"
                value={startDay}
                onChange={(event) => setStartDay(event.target.value)}
              />
            </div>
            {periodLabel ? (
              <p className="m-0 text-sm text-muted-foreground">
                Período atual: <strong className="text-foreground">{periodLabel}</strong>
              </p>
            ) : null}
            <Button loading={saving} type="submit" variant="secondary">
              Salvar período
            </Button>
          </form>
        )}
      </div>
    </section>
  );
}

function PeriodSummary({ advice, loading }: { advice: Advice | null; loading: boolean }) {
  if (loading) {
    return (
      <section className={styles.sectionCard}>
        <div className={styles.sectionBody}>
          <div className={styles.skeleton} style={{ height: 120 }} />
        </div>
      </section>
    );
  }

  const totals = advice?.totais;

  return (
    <section className={styles.sectionCard}>
      <div className={styles.sectionHeader}>
        <span className={styles.sectionIcon}>
          <Wallet size={18} />
        </span>
        <div>
          <h2 className={styles.sectionTitle}>Resumo do período</h2>
          <p className={styles.sectionDescription}>{advice?.periodo?.rotulo ?? "Período atual"}</p>
        </div>
      </div>
      <div className={styles.sectionBody}>
        <ul className="m-0 grid list-none gap-3 p-0">
          <li className="flex items-center justify-between gap-3 text-sm">
            <span className="inline-flex items-center gap-2 text-muted-foreground">
              <TrendingUp size={15} />
              Entradas até hoje
            </span>
            <span className="font-semibold tabular-nums amount-positive">
              {formatCurrency(totals?.rendaAteHoje ?? 0)}
            </span>
          </li>
          <li className="flex items-center justify-between gap-3 text-sm">
            <span className="inline-flex items-center gap-2 text-muted-foreground">
              <TrendingDown size={15} />
              Saídas até hoje
            </span>
            <span className="font-semibold tabular-nums amount-negative">
              {formatCurrency(totals?.saidasAteHoje ?? 0)}
            </span>
          </li>
          <li className="flex items-center justify-between gap-3 text-sm">
            <span className="inline-flex items-center gap-2 text-muted-foreground">
              <PiggyBank size={15} />
              Patrimônio total
            </span>
            <span className="font-semibold tabular-nums">{formatCurrency(totals?.totalPatrimonio ?? 0)}</span>
          </li>
          <li className="flex items-center justify-between gap-3 text-sm">
            <span className="text-muted-foreground">Gasto diário saudável</span>
            <span className="font-semibold tabular-nums">
              {formatCurrency(advice?.gastoDiarioSaudavel ?? 0)}
            </span>
          </li>
        </ul>
      </div>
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
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!session?.user) return null;

  const handleLogout = async () => {
    try {
      await authClient.signOut();
    } catch {
      // ignore
    }
    window.location.href = "/auth/login";
  };

  return (
    <div className="mx-auto grid w-full max-w-5xl gap-6">
      <PageHeader
        description="Suas informações de conta e um panorama rápido das finanças."
        eyebrow="Conta"
        title="Perfil"
      />

      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <div className={styles.heroProfile}>
            <ProfileAvatar image={session.user.image} name={session.user.name} />
            <div className={styles.heroText}>
              <h2 className={styles.heroName}>{session.user.name}</h2>
              <p className={styles.heroEmail}>{session.user.email}</p>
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
          <IconButton label="Sair da conta" onClick={handleLogout} type="button" variant="secondary">
            <LogOut size={18} />
          </IconButton>
        </div>
      </section>

      <ProfileMetrics advice={advice} loading={metricsLoading} />

      <div className={styles.settingsGrid}>
        <ProfileEditForm key={session.user.name + (session.user.image || "")} user={session.user} />
        <div className="grid gap-5">
          <PeriodSummary advice={advice} loading={metricsLoading} />
          <FinancialPreferencesCard />
          <section className={styles.sectionCard}>
            <div className={styles.sectionBody}>
              <Button className="w-full" onClick={handleLogout} variant="danger">
                <LogOut size={16} />
                Sair da conta
              </Button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
