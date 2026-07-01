import { Card, CardContent } from "@/components/atoms/card";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";

type MetricCardsProps = {
  income: number;
  expense: number;
  financeScore: {
    score: number;
    label: string;
    hint: string;
  };
  projected: number;
};

function projectedClass(projected: number) {
  if (projected > 0) return "amount-positive";
  if (projected < 0) return "amount-negative";
  return "amount-neutral";
}

export function MetricCards({ financeScore, income, expense, projected }: MetricCardsProps) {
  return (
    <div className="grid gap-3 md:grid-cols-[minmax(180px,0.8fr)_minmax(260px,1.2fr)]">
      <div className="grid gap-3">
        <Card className="rounded-[var(--finansee-radius-lg)]">
          <CardContent className="grid gap-2 p-5">
            <div className="text-sm font-medium text-muted-foreground">Entradas</div>
            <div className="text-2xl font-bold tracking-tight amount-positive">{formatCurrency(income)}</div>
            <div className="text-sm text-muted-foreground">Até a data de hoje</div>
          </CardContent>
        </Card>
        <Card className="rounded-[var(--finansee-radius-lg)]">
          <CardContent className="grid gap-2 p-5">
            <div className="text-sm font-medium text-muted-foreground">Saídas</div>
            <div className="text-2xl font-bold tracking-tight amount-negative">{formatCurrency(expense)}</div>
            <div className="text-sm text-muted-foreground">Até a data de hoje</div>
          </CardContent>
        </Card>
      </div>
      <Card className="rounded-[var(--finansee-radius-lg)]">
        <CardContent className="grid gap-3 p-5">
          <div className="grid gap-2">
            <div className="text-sm font-medium text-muted-foreground">Projeção para o fim do mês</div>
            <div className={cn("text-2xl font-bold tracking-tight", projectedClass(projected))}>
              {formatCurrency(projected)}
            </div>
            <div className="text-sm text-muted-foreground">Considerando gastos previstos</div>
          </div>
          <div className="border-t border-border pt-3">
            <div className="text-sm font-medium text-muted-foreground">Qualidade financeira</div>
            <div className="mt-1 text-base font-bold tracking-tight text-foreground">{financeScore.label}</div>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary" style={{ width: `${financeScore.score}%` }} />
          </div>
          <div className="text-sm text-muted-foreground">{financeScore.hint}</div>
        </CardContent>
      </Card>
    </div>
  );
}
