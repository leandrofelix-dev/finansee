import { useState } from "react";
import { Link } from "react-router-dom";
import { Camera } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { apiUpload } from "@/lib/api-helpers";
import { notify } from "@/components/organismos/AppToast";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/atoms/card";
import { Input } from "@/components/atoms/input";
import { Button } from "@/components/atoms/Button";
import { Label } from "@/components/atoms/label";
import { AuthShell } from "@/components/moleculas/AuthShell";
import { FormAlert } from "@/components/moleculas/FormAlert";

export function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const validatePassword = (pass: string) => {
    const hasLetter = /[A-Za-z]/.test(pass);
    const hasNumber = /\d/.test(pass);
    return pass.length >= 8 && hasLetter && hasNumber;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!validatePassword(password)) {
      setError("A senha deve ter pelo menos 8 caracteres, contendo letras e números.");
      return;
    }

    setLoading(true);
    try {
      await authClient.signUp.email(
        {
          email,
          password,
          name,
        },
        {
          onSuccess: async () => {
            if (avatarFile) {
              try {
                const url = await apiUpload(avatarFile);
                await authClient.updateUser({ image: url });
              } catch {
                notify({
                  title: "Conta criada, mas não foi possível enviar a foto. Adicione no perfil.",
                  type: "error",
                });
              }
            }
            window.location.href = "/";
          },
          onError: (ctx) => {
            setError(ctx.error.message || "Erro ao criar conta.");
          },
        }
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erro desconhecido.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <Card className="w-full max-w-md border-border shadow-[var(--shadow-card)]">
        <CardHeader>
          <p className="text-[0.76rem] font-bold uppercase tracking-[0.1em] text-muted-foreground">Nova conta</p>
          <CardTitle className="text-[clamp(1.5rem,3vw,2rem)] font-extrabold tracking-[-0.03em]">Criar conta</CardTitle>
          <CardDescription>Cadastre-se para gerenciar suas finanças</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="name">Nome</Label>
              <Input id="name" type="text" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="space-y-1">
              <Label htmlFor="email">E-mail</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="space-y-1">
              <Label htmlFor="password">Senha</Label>
              <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <div className="space-y-1">
              <Label>Foto de Perfil (Opcional)</Label>
              <div className="mt-2 flex items-center gap-6">
                <div className="group relative size-24 shrink-0 cursor-pointer">
                  <input
                    type="file"
                    accept="image/*"
                    disabled={loading}
                    className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setAvatarFile(file);
                      setAvatarPreview(URL.createObjectURL(file));
                    }}
                  />
                  {avatarPreview ? (
                    <img src={avatarPreview} alt="Avatar" className="size-24 rounded-full border-2 border-primary object-cover shadow-sm" />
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
            {error ? <FormAlert>{error}</FormAlert> : null}
            <Button type="submit" className="w-full" loading={loading}>
              Criar Conta
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex justify-center text-sm">
          <p>
            Já tem uma conta?{" "}
            <Link to="/auth/login" className="text-primary underline">
              Entrar
            </Link>
          </p>
        </CardFooter>
      </Card>
    </AuthShell>
  );
}
