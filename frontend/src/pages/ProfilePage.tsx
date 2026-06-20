import { useCallback, useEffect, useState } from "react";
import { Camera, CalendarRange, Loader2, LogOut, User } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { apiFetchJson, apiUpload, resolveAssetUrl } from "@/lib/api-helpers";
import { notify } from "@/components/organismos/AppToast";
import { Button } from "@/components/atoms/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card";
import { Input } from "@/components/atoms/input";
import { Label } from "@/components/atoms/label";
import { PageHeader } from "@/components/moleculas/PageHeader";

function ProfileEditForm({ user }: { user: { name: string; email: string; image?: string | null } }) {
  const [name, setName] = useState(user.name || "");
  const [avatar, setAvatar] = useState(user.image || "");
  const [updating, setUpdating] = useState(false);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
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
    } catch (err: unknown) {
      notify({
        id: toastId,
        title: err instanceof Error ? err.message : "Erro ao atualizar perfil.",
        type: "error",
      });
    } finally {
      setUpdating(false);
    }
  };

  return (
    <Card className="shadow-[var(--shadow-card)]">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base font-bold">
          <User size={18} className="text-primary" />
          Editar Dados
        </CardTitle>
        <CardDescription>Atualize as informações do seu perfil</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleUpdate} className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="profile-name">Nome</Label>
            <Input id="profile-name" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="space-y-1">
            <Label htmlFor="profile-email">E-mail (Não editável)</Label>
            <Input id="profile-email" type="email" value={user.email} disabled className="cursor-not-allowed bg-muted text-muted-foreground" />
          </div>
          <div className="space-y-1">
            <Label>Foto de Perfil</Label>
            <div className="mt-2 flex items-center gap-6">
              <div className="group relative size-24 shrink-0 cursor-pointer">
                <input
                  type="file"
                  accept="image/*"
                  disabled={updating}
                  className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const toastId = "profile-upload";
                    notify({ id: toastId, title: "Enviando foto...", type: "loading" });
                    try {
                      const url = await apiUpload(file);
                      setAvatar(url);
                      notify({
                        id: toastId,
                        title: "Foto carregada! Clique em Salvar para atualizar.",
                        type: "success",
                      });
                    } catch (err: unknown) {
                      notify({
                        id: toastId,
                        title: err instanceof Error ? err.message : "Erro no upload",
                        type: "error",
                      });
                    }
                  }}
                />
                {avatar ? (
                  <img src={resolveAssetUrl(avatar)} alt="Avatar" className="size-24 rounded-full border-2 border-primary object-cover shadow-sm" />
                ) : (
                  <div className="flex size-24 items-center justify-center rounded-full border-2 border-primary/20 bg-accent text-3xl font-bold text-accent-foreground shadow-sm">
                    {name ? name.charAt(0).toUpperCase() : "?"}
                  </div>
                )}
                <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                  <Camera className="size-8 text-white" />
                </div>
              </div>
            </div>
          </div>
          <Button type="submit" className="w-full md:w-auto" loading={updating}>
            Salvar Alterações
          </Button>
        </form>
      </CardContent>
    </Card>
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
    <Card className="shadow-[var(--shadow-card)]">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base font-bold">
          <CalendarRange size={18} className="text-primary" />
          Período financeiro
        </CardTitle>
        <CardDescription>
          Define quando começa e termina seu ciclo mensal (ex.: dia do pagamento → véspera do próximo).
        </CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center py-6">
            <Loader2 className="size-6 animate-spin text-primary" />
          </div>
        ) : (
          <form className="space-y-4" onSubmit={handleSave}>
            <div className="space-y-1">
              <Label htmlFor="financial-period-start">Dia de início (1–31)</Label>
              <Input
                id="financial-period-start"
                type="number"
                min={1}
                max={31}
                value={startDay}
                onChange={(event) => setStartDay(event.target.value)}
                required
              />
            </div>
            {periodLabel ? (
              <p className="text-sm text-muted-foreground">
                Período atual: <strong>{periodLabel}</strong>
              </p>
            ) : null}
            <Button type="submit" loading={saving}>
              Salvar período
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}

export function ProfilePage() {
  const { data: session, isPending } = authClient.useSession();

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
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader eyebrow="Conta" title="Perfil" />
      <div className="flex flex-col items-center gap-6 border-b border-border pb-6 md:flex-row">
        {session.user.image ? (
          <img
            src={resolveAssetUrl(session.user.image)}
            alt={session.user.name}
            className="size-24 rounded-full border-2 border-primary object-cover shadow-[var(--shadow-card)]"
          />
        ) : (
          <div className="flex size-24 items-center justify-center rounded-full border-2 border-primary/20 bg-accent text-3xl font-bold text-accent-foreground shadow-[var(--shadow-card)]">
            {session.user.name?.charAt(0).toUpperCase() ?? "?"}
          </div>
        )}
        <div className="space-y-1 text-center md:text-left">
          <h2 className="text-xl font-bold text-foreground">{session.user.name}</h2>
          <p className="text-sm text-muted-foreground">{session.user.email}</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2 space-y-6">
          <ProfileEditForm key={session.user.name + (session.user.image || "")} user={session.user} />
          <FinancialPreferencesCard />
        </div>
        <Card className="h-fit border-destructive/20 bg-destructive/5 shadow-[var(--shadow-card)]">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-bold text-destructive-foreground">
              <LogOut size={18} />
              Sair da Conta
            </CardTitle>
            <CardDescription>Encerre sua sessão atual</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={handleLogout} variant="danger" className="flex w-full items-center justify-center gap-2">
              <LogOut size={16} />
              Sair
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
