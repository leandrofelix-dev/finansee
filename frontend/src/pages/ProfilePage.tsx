import { useEffect, useState } from "react";
import { CalendarRange, Camera, Moon } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { apiRequest, apiUpload } from "@/lib/api-client";
import { isDemoLocation } from "@/lib/demo-session";
import { useApiDiscovery } from "@/context/ApiDiscoveryContext";
import { notify } from "@/components/organismos/AppToast";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/input";
import { ProfileFinancialPreferencesForm } from "@/components/moleculas/ProfileFinancialPreferencesForm";
import { AccentColorPicker } from "@/components/moleculas/AccentColorPicker";
import { ThemeToggle } from "@/components/moleculas/ThemeToggle";
import { PageHeader } from "@/components/moleculas/PageHeader";
import { ProfilePageSkeleton } from "@/components/moleculas/PageSkeletons";
import { LogoutButton } from "@/components/organismos/UserAvatarButton";
import { fetchResource } from "@/lib/hateoas-helpers";
import type { Advice } from "@/types/domain";
import { UserAvatar } from "@/components/atoms/UserAvatar";
import styles from "./ProfilePage.module.css";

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
  const { reload } = useApiDiscovery();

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
      if (isDemoLocation()) {
        await apiRequest("/api/v1/demo/profile", {
          method: "PATCH",
          body: { name: name.trim(), image: avatar || null },
        });
        await reload();
        notify({ id: toastId, title: "Perfil atualizado com sucesso!", type: "success" });
      } else {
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
      }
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
  const { links, user: demoUser } = useApiDiscovery();
  const demo = isDemoLocation();
  const profileUser = demo ? demoUser : session?.user;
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

  if (!demo && isPending) {
    return <ProfilePageSkeleton />;
  }

  if (!profileUser) return null;

  return (
    <div className="mx-auto grid w-full max-w-5xl gap-10">
      <PageHeader
        description="Suas informações de contas e preferências."
        eyebrow="Conta"
        title="Perfil"
      />

      <ProfileHero
        advice={advice}
        metricsLoading={metricsLoading}
        user={profileUser}
      />

      <section aria-label="Preferências">
        <ProfileFinancialPreferencesForm
          currentInvestments={advice?.totais?.outrosInvestimentos ?? 0}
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
