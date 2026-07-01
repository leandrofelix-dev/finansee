import { fetchResource, linkWithQuery } from "@/lib/hateoas-helpers";
import { useApiDiscovery } from "@/context/ApiDiscoveryContext";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/atoms/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card";
import { DateInput } from "@/components/moleculas/FormControls";
import { PageHeader } from "@/components/moleculas/PageHeader";
import { ProjectionPageSkeleton } from "@/components/moleculas/PageSkeletons";
import { formatCurrency } from "@/lib/format";
import { toDateInputValue } from "@/lib/form-dates";
import styles from "./ProjectionPlanner.module.css";

type ProjectionEvent = {
  type: string;
  label: string;
  amount: number;
};

type ProjectionDay = {
  date: string;
  balance: number;
};

type EventGroup = {
  date: string;
  events: ProjectionEvent[];
};

type InstallmentEnding = {
  id: string;
  descricao: string;
  cartao: string;
  endsAt: string;
  quantidadeParcelas: number;
};

type Projection = {
  targetDate: string;
  projectedBalance: number;
  points: ProjectionDay[];
  events: EventGroup[];
  installmentEndings: InstallmentEnding[];
};

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

function defaultTargetDate() {
  const date = new Date();
  date.setMonth(date.getMonth() + 3);
  return toDateInputValue(date);
}

export function ProjectionPlanner() {
  const { links } = useApiDiscovery();
  const [targetDate, setTargetDate] = useState(defaultTargetDate);
  const [projection, setProjection] = useState<Projection | null>(null);
  const [message, setMessage] = useState("Calculando projeção...");
  const [loading, setLoading] = useState(true);

  const loadProjection = useCallback(async (date: string) => {
    const projectionsLink = links?.projections;
    if (!projectionsLink?.href) {
      setMessage("Não foi possível calcular a projeção para essa data.");
      setProjection(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setMessage("Calculando projeção...");
    try {
      const response = await fetchResource<Projection>(
        linkWithQuery(projectionsLink, { targetDate: date })
      );
      setProjection(response?.data ?? null);
      setMessage("Projeção atualizada.");
    } catch {
      setMessage("Não foi possível calcular a projeção para essa data.");
      setProjection(null);
    } finally {
      setLoading(false);
    }
  }, [links]);

  useEffect(() => {
    // Client-side bootstrap fetch for the selected projection range.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadProjection(targetDate);
  }, [loadProjection, targetDate]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    loadProjection(targetDate);
  }

  const balances = projection?.points.map((point) => point.balance) ?? [];
  const min = Math.min(0, ...balances);
  const max = Math.max(1, ...balances);
  const range = max - min || 1;

  if (loading && !projection) {
    return (
      <div className={styles.page}>
        <ProjectionPageSkeleton />
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <PageHeader
        actions={
          <form className="flex min-w-0 flex-col items-stretch gap-2 self-start rounded-xl border border-border bg-card p-2 sm:flex-row sm:items-center" onSubmit={submit}>
            <DateInput
              min={toDateInputValue(new Date())}
              onChange={(event) => setTargetDate(event.target.value)}
              value={targetDate}
            />
            <Button type="submit">
              <RefreshCw size={16} />
              Recalcular
            </Button>
          </form>
        }
        description="Veja como receitas recorrentes, despesas fixas com margem de variação e parcelamentos afetam o saldo previsto no caminho até o dia escolhido."
        eyebrow="Simulação temporal"
        title="Projeções até uma data futura"
      />

      <section className="grid min-w-0 gap-4 md:grid-cols-3">
        <Metric label="Saldo projetado" value={formatCurrency(projection?.projectedBalance ?? 0)} />
        <Metric label="Dias simulados" value={String(projection?.points.length ?? 0)} />
        <Metric label="Status" value={message} />
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Linha do tempo do saldo</CardTitle>
          <CardDescription>cada barra representa um dia</CardDescription>
        </CardHeader>
        {projection?.points.length ? (
          <CardContent>
            <div className={styles.chart} aria-label="Gráfico de saldo projetado diário">
            {projection.points.map((point) => {
              const height = 12 + ((point.balance - min) / range) * 88;
              return (
                <div
                  key={point.date}
                  className={styles.bar}
                  style={{ height: `${height}%` }}
                  title={`${dateFormatter.format(new Date(point.date))}: ${formatCurrency(point.balance)}`}
                />
              );
            })}
            </div>
          </CardContent>
        ) : (
          <CardContent>
            <div className={styles.empty}>Sem dados suficientes para montar a linha do tempo.</div>
          </CardContent>
        )}
      </Card>

      <section className={styles.lists}>
        <Card>
          <CardHeader>
            <CardTitle>Eventos da projeção</CardTitle>
            <CardDescription>entradas e saídas previstas</CardDescription>
          </CardHeader>
          <CardContent>
            {projection?.events.length ? (
              projection.events.slice(0, 12).map((group) => (
                <div key={group.date} className={styles.event}>
                  <div className={styles.eventDate}>{dateFormatter.format(new Date(group.date))}</div>
                  <ul className={styles.eventItems}>
                    {group.events.map((event, index) => (
                      <li key={`${group.date}-${event.type}-${index}`}>
                        {event.label}{" "}
                        <strong className={event.amount >= 0 ? "amount-positive" : "amount-negative"}>
                          {formatCurrency(event.amount)}
                        </strong>
                      </li>
                    ))}
                  </ul>
                </div>
              ))
            ) : (
              <div className={styles.empty}>Nenhum evento no intervalo.</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Fim dos parcelamentos</CardTitle>
            <CardDescription>mês em que cada compra termina</CardDescription>
          </CardHeader>
          <CardContent>
            {projection?.installmentEndings.length ? (
              projection.installmentEndings.map((ending) => (
                <div key={ending.id} className={styles.ending}>
                  <strong>{ending.descricao}</strong>
                  <div className={styles.endingDate}>
                    {ending.cartao} · {ending.quantidadeParcelas} parcelas · termina em{" "}
                    {dateFormatter.format(new Date(ending.endsAt))}
                  </div>
                </div>
              ))
            ) : (
              <div className={styles.empty}>Nenhum parcelamento cadastrado.</div>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardContent className="grid gap-1.5 p-5">
        <div className="text-sm font-medium text-muted-foreground">{label}</div>
        <div className="text-xl font-bold tracking-tight text-foreground">{value}</div>
      </CardContent>
    </Card>
  );
}
