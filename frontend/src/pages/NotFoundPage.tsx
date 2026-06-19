import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <main className="app-content mx-auto max-w-xl text-center">
      <h1 className="text-2xl font-semibold">Página não encontrada</h1>
      <p className="mt-2 text-muted-foreground">A rota solicitada não existe neste frontend.</p>
      <Link to="/" className="mt-4 inline-block text-primary underline-offset-4 hover:underline">
        Voltar ao início
      </Link>
    </main>
  );
}
