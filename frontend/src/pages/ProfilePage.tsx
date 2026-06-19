import { useState } from "react";
import { Camera, Loader2, LogOut, User } from "lucide-react";
import { toast, Toaster } from "react-hot-toast";
import { authClient } from "@/lib/auth-client";
import { apiUpload, resolveAssetUrl } from "@/lib/api-helpers";
import { Button } from "@/components/atoms/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card";
import { Input } from "@/components/atoms/input";
import { Label } from "@/components/atoms/label";

function ProfileEditForm({ user }: { user: { name: string; email: string; image?: string | null } }) {
  const [name, setName] = useState(user.name || "");
  const [avatar, setAvatar] = useState(user.image || "");
  const [updating, setUpdating] = useState(false);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("O nome não pode ficar vazio.");
      return;
    }

    setUpdating(true);
    try {
      await authClient.updateUser(
        { name, image: avatar || undefined },
        {
          onSuccess: () => {
            toast.success("Perfil atualizado com sucesso!");
          },
          onError: (ctx) => {
            toast.error(ctx.error.message || "Erro ao atualizar perfil.");
          },
        }
      );
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Erro ao atualizar perfil.");
    } finally {
      setUpdating(false);
    }
  };

  return (
    <Card className="shadow-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg font-semibold">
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
                    const toastId = toast.loading("Enviando foto...");
                    try {
                      const url = await apiUpload(file);
                      setAvatar(url);
                      toast.success("Foto carregada! Clique em Salvar para atualizar.", { id: toastId });
                    } catch (err: unknown) {
                      toast.error(err instanceof Error ? err.message : "Erro no upload", { id: toastId });
                    }
                  }}
                />
                {avatar ? (
                  <img src={resolveAssetUrl(avatar)} alt="Avatar" className="size-24 rounded-full border-2 border-primary object-cover shadow-sm" />
                ) : (
                  <div className="flex size-24 items-center justify-center rounded-full border-2 border-primary/20 bg-primary/10 text-3xl font-bold text-primary shadow-sm">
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
      <Toaster position="top-right" />
      <div className="flex flex-col items-center gap-6 border-b border-border pb-6 md:flex-row">
        {session.user.image ? (
          <img
            src={resolveAssetUrl(session.user.image)}
            alt={session.user.name}
            className="size-24 rounded-full border-2 border-primary object-cover shadow-md"
          />
        ) : (
          <div className="flex size-24 items-center justify-center rounded-full border-2 border-primary/20 bg-primary/10 text-3xl font-bold text-primary shadow-md">
            {session.user.name?.charAt(0).toUpperCase() ?? "?"}
          </div>
        )}
        <div className="space-y-1 text-center md:text-left">
          <h1 className="text-2xl font-bold">{session.user.name}</h1>
          <p className="text-sm text-muted-foreground">{session.user.email}</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2">
          <ProfileEditForm key={session.user.name + (session.user.image || "")} user={session.user} />
        </div>
        <Card className="h-fit border-destructive/20 bg-destructive/5 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg font-semibold text-destructive">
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
