import { Link } from "react-router-dom";
import { BarChart3, ChartPie, Sparkles, Tags } from "lucide-react";

import { Button } from "@/components/atoms/Button";
import { formatCurrency } from "@/lib/format";
import styles from "./dashboard.module.css";

type AdvisorPanelProps = {
  gastoDiarioSaudavel: number;
  diasRestantes: number;
  onShowCategories?: () => void;
  onShowCashflow?: () => void;
};

export function AdvisorPanel({
  gastoDiarioSaudavel,
  diasRestantes,
  onShowCategories,
  onShowCashflow,
}: AdvisorPanelProps) {
  return (
    <article className={styles.card}>
      <div className={styles.cardBody}>
        <div className={styles.advisor}>
          <div className="flex items-center gap-2">
            <span className="financee-ai-glow grid size-9 place-items-center rounded-full bg-[image:var(--financee-gradient)] text-white">
              <Sparkles size={16} />
            </span>
            <h3 className={styles.advisorTitle}>Assistente financee</h3>
          </div>
          <p className={styles.advisorText}>
            Olá! Posso ajudar você a acompanhar o orçamento diário, revisar categorias e projetar seu
            saldo com base nos dados reais da sua conta.
          </p>
          <div className={styles.advisorHighlight}>
            Gasto diário saudável: {formatCurrency(gastoDiarioSaudavel)} · {diasRestantes} dias restantes
          </div>
          <div className={styles.advisorActions}>
            <button className={styles.advisorButton} onClick={onShowCategories} type="button">
              <Tags size={14} className="mr-1 inline" />
              Metas por categoria
            </button>
            <button className={styles.advisorButton} onClick={onShowCashflow} type="button">
              <ChartPie size={14} className="mr-1 inline" />
              Fluxo de caixa
            </button>
            <Button render={<Link to="/projections" />} size="sm" variant="gradient">
              <BarChart3 size={14} />
              Projeções
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}
