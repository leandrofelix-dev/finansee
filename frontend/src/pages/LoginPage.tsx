import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { authClient } from "@/lib/auth-client";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/atoms/card";
import { Input } from "@/components/atoms/input";
import { Button } from "@/components/atoms/Button";
import { Label } from "@/components/atoms/label";
import { AuthShell } from "@/components/moleculas/AuthShell";
import { FormAlert } from "@/components/moleculas/FormAlert";

export function LoginPage() {
  const [params] = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const redirectTo = params.get("redirect") || "/";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await authClient.signIn.email(
        { email, password },
        {
          onSuccess: () => {
            window.location.href = redirectTo;
          },
          onError: (ctx) => {
            setError(ctx.error.message || "E-mail ou senha incorretos.");
          },
        }
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erro desconhecido");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <Card className="w-full max-w-md border-0 bg-[var(--finansee-surface)]">
        <CardHeader>
          <p className="text-[0.76rem] font-bold uppercase tracking-[0.1em] text-muted-foreground">Acesso</p>
          <CardTitle className="text-[clamp(1.5rem,3vw,2rem)] font-extrabold tracking-[-0.03em]">Entrar</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                placeholder="seu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                type="password"
                placeholder="********"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            {error ? <FormAlert>{error}</FormAlert> : null}
            <Button type="submit" className="w-full" loading={loading}>
              Entrar
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex flex-col items-center gap-2 text-sm">
          <p>
            Ainda não tem conta?{" "}
            <Link to="/auth/register" className="text-primary underline">
              Registre-se
            </Link>
          </p>
          <p>
            <a href="/demo" className="text-primary underline">
              Abrir demonstração
            </a>
          </p>
        </CardFooter>
      </Card>
    </AuthShell>
  );
}
