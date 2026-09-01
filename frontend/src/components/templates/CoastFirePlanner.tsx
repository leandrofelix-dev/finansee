import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronDown, Flame, Info, PiggyBank, Target, TrendingUp, Wallet } from "lucide-react";
import { ApiError, followLink } from "@/lib/api-client";
import { useApiDiscovery } from "@/context/ApiDiscoveryContext";
import { notify } from "@/components/organismos/AppToast";
import { Button } from "@/components/atoms/Button";
import { Field, StyledInput } from "@/components/moleculas/FormControls";
import { PageHeader } from "@/components/moleculas/PageHeader";
import { AmountDisplay } from "@/components/moleculas/AmountDisplay";
import { SegmentedControl } from "@/components/moleculas/SegmentedControl";
import { DashboardSectionTitle } from "@/components/moleculas/DashboardSectionTitle";
import { CoastFirePageSkeleton } from "@/components/moleculas/PageSkeletons";
import { CoastFireTimelineChart, formatMilestoneAmount } from "@/components/organismos/dashboard/CoastFireTimelineChart";
import { fetchResource } from "@/lib/hateoas-helpers";
import { formatCurrency, formatDate } from "@/lib/format";
import { useHideValues } from "@/hooks/useHideValues";
import { cn } from "@/lib/utils";
import type { CoastFireResource, CoastFireSimulation } from "@/types/domain";
import type { Link as HateoasLink } from "@/types/hateoas";
import styles from "./CoastFirePlanner.module.css";
import dashboardStyles from "@/components/organismos/dashboard/dashboard.module.css";

type PlannerMode = "when" | "contribution";

export function CoastFirePlanner() {
  const { links } = useApiDiscovery();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [assumptionsOpen, setAssumptionsOpen] = useState(false);
  const [mode, setMode] = useState<PlannerMode>("when");
  const [resource, setResource] = useState<CoastFireResource | null>(null);
  const [simulateLink, setSimulateLink] = useState<HateoasLink | null>(null);
  const [targetCoastAge, setTargetCoastAge] = useState(35);
  const skipSimulateRef = useRef(true);

  const applyResource = useCallback((next: CoastFireResource) => {
    setResource(next);
    if (next.plano.targetCoastAge) {
      setTargetCoastAge(next.plano.targetCoastAge);
      setMode("contribution");
    }
    skipSimulateRef.current = true;
  }, []);

  useEffect(() => {
    const coastFireLink = links?.coastFire;
    if (!coastFireLink) {
      setLoading(false);
      return;
    }

    setLoading(true);
    void fetchResource<CoastFireResource>(coastFireLink)
      .then((response) => {
        if (!response?.data) return;
        applyResource(response.data);
        setSimulateLink(response.links.simulate ?? { ...coastFireLink, method: "POST" });
      })
      .catch((error: unknown) => {
        notify({
          title: error instanceof Error ? error.message : "Não foi possível carregar o Coast FIRE.",
          type: "error",
        });
      })
      .finally(() => setLoading(false));
  }, [applyResource, links]);

  const plan = resource?.plano;

  useEffect(() => {
    if (!resource?.birthDate || !simulateLink || !plan || loading) {
      return;
    }

    if (skipSimulateRef.current) {
      skipSimulateRef.current = false;
      return;
    }

    const handle = window.setTimeout(() => {
      void (async () => {
        try {
          const response = await followLink<CoastFireResource>(simulateLink, {
            retirementAge: plan.retirementAge,
            monthlyContribution: plan.monthlyContribution,
            desiredMonthlyIncome: plan.desiredMonthlyIncome,
            realReturnRatePercent: plan.realReturnRatePercent,
            withdrawalRatePercent: plan.withdrawalRatePercent,
            targetCoastAge: mode === "contribution" ? targetCoastAge : null,
            persist: false,
          });
          setResource(response.data);
          skipSimulateRef.current = true;
        } catch (error) {
          notify({
            title: error instanceof ApiError ? error.message : "Não foi possível atualizar a simulação.",
            type: "error",
          });
        }
      })();
    }, 450);

    return () => window.clearTimeout(handle);
  }, [loading, mode, plan, resource?.birthDate, simulateLink, targetCoastAge]);

  const simulation = resource?.simulacao ?? null;
  const requiredContribution = simulation?.aporteMensalNecessario;

  if (loading) {
    return <CoastFirePageSkeleton />;
  }

  return (
    <div className={styles.page}>
      <PageHeader
        description="Descubra quando seus investimentos passam a crescer sozinhos até a renda que você quer na aposentadoria."
        eyebrow="Planejamento"
        title="Coast FIRE"
      />

      {!resource?.birthDate ? (
        <section className={styles.emptyHint}>
          <DashboardSectionTitle icon={Info}>Cadastre sua data de nascimento no perfil</DashboardSectionTitle>
          <p>
            A idade entra no cálculo automaticamente a partir da data de nascimento. Ela é cadastrada apenas em
            Perfil.
          </p>
          <div>
            <Button onClick={() => navigate("/profile")} type="button">
              Ir para o perfil
            </Button>
          </div>
        </section>
      ) : (
        <>
          <section className={styles.panel}>
            <div className={styles.planBar}>
              <div className={styles.panelHeader}>
                <h2 className={styles.panelTitle}>Seu plano</h2>
                <p className={styles.panelSubtitle}>
                  <AmountDisplay value={resource.plano.desiredMonthlyIncome} />
                  /mês · {resource.plano.retirementAge} anos · aporte{" "}
                  <AmountDisplay value={resource.plano.monthlyContribution} /> ·{" "}
                  {resource.plano.realReturnRatePercent.toLocaleString("pt-BR")}% · patrimônio investido{" "}
                  <AmountDisplay value={resource.patrimonioInvestido} />
                </p>
              </div>
              <Button onClick={() => navigate("/profile")} type="button" variant="secondary">
                Editar no perfil
              </Button>
            </div>

            <SegmentedControl
              onChange={setMode}
              options={[
                { id: "when", label: "Quando atinjo" },
                { id: "contribution", label: "Quanto aportar" },
              ]}
              value={mode}
            />

            {mode === "contribution" ? (
              <Field label="Quero atingir o Coast FIRE aos">
                <StyledInput
                  max={resource.plano.retirementAge - 1}
                  min={resource.idadeAtual ?? 18}
                  onChange={(event) =>
                    setTargetCoastAge(
                      Number.parseInt(event.target.value, 10) || resource.plano.retirementAge - 1
                    )
                  }
                  step={1}
                  type="number"
                  value={targetCoastAge}
                />
              </Field>
            ) : null}
            <p className={styles.wageNote}>
              {resource.reservaCompleta === false ? (
                <>
                  A reserva ainda não está completa
                  {resource.mesesAteAportesEmInvestimentos
                    ? ` (${resource.mesesAteAportesEmInvestimentos} ${
                        resource.mesesAteAportesEmInvestimentos === 1 ? "mês" : "meses"
                      })`
                    : ""}
                  . Até lá o aporte vai só para ela; o gráfico só conta aportes em investimentos depois disso. Valor
                  cadastrado em <Link to="/patrimony">Reserva & investimentos</Link>.
                </>
              ) : (
                <>
                  Patrimônio investido hoje, sem a reserva de emergência. Com a reserva completa, o aporte mensal vai
                  para investimentos. Cadastre em <Link to="/patrimony?view=investments">Reserva & investimentos</Link>.
                </>
              )}
            </p>
          </section>

          <CoastFireResult
            assumptionsOpen={assumptionsOpen}
            mode={mode}
            onToggleAssumptions={() => setAssumptionsOpen((open) => !open)}
            requiredContribution={requiredContribution}
            resource={resource}
            simulation={simulation}
            targetCoastAge={targetCoastAge}
          />
        </>
      )}
    </div>
  );
}

function CoastFireResult({
  assumptionsOpen,
  mode,
  onToggleAssumptions,
  requiredContribution,
  resource,
  simulation,
  targetCoastAge,
}: {
  assumptionsOpen: boolean;
  mode: PlannerMode;
  onToggleAssumptions: () => void;
  requiredContribution: number | null | undefined;
  resource: CoastFireResource;
  simulation: CoastFireSimulation | null;
  targetCoastAge: number;
}) {
  const navigate = useNavigate();
  useHideValues();
  const returnRate = resource.plano.realReturnRatePercent;
  const withdrawalRate = resource.plano.withdrawalRatePercent;
  const milestones = useMemo(() => {
    if (!simulation) return [];
    const start = simulation.projecao[0];
    const coast = simulation.projecao.find((row) => row.coastFire);
    const end = simulation.projecao.at(-1);
    const coastBeforeRetirement = Boolean(coast && end && coast.year !== end.year);
    return [
      start ? { year: start.year, amount: start.patrimonioFinal, label: `${start.age} anos · hoje` } : null,
      coastBeforeRetirement
        ? { year: coast!.year, amount: coast!.patrimonioFinal, label: `${coast!.age} anos · Coast FIRE` }
        : null,
      end ? { year: end.year, amount: end.patrimonioFinal, label: `${end.age} anos · aposentadoria` } : null,
    ].filter(Boolean) as Array<{ year: number; amount: number; label: string }>;
  }, [simulation]);

  if (!simulation || simulation.rendaMensalDesejada <= 0) {
    return (
      <section className={styles.emptyHint}>
        <p>
          Defina a renda que você quer na aposentadoria no perfil para ver o Coast FIRE, o patrimônio projetado e a
          linha do tempo.
        </p>
        <div>
          <Button onClick={() => navigate("/profile")} type="button">
            Ir para o perfil
          </Button>
        </div>
      </section>
    );
  }

  const coast = simulation.coastFire;
  const retirement = simulation.aposentadoria;
  const reachedTarget = retirement.patrimonio + 0.01 >= simulation.patrimonioAlvo;
  const coastedBeforeRetirement =
    coast.atingido && coast.idade != null && coast.idade < retirement.idade;

  return (
    <>
      <section className={cn(styles.heroCard, dashboardStyles.projectionCard)}>
        {coastedBeforeRetirement ? (
          <>
            <div className={styles.heroEyebrow}>Seu Coast FIRE</div>
            <div className={styles.heroAge}>
              {coast.jaAtingido ? "Você já pode coastar" : `${coast.idade} anos · ${coast.ano}`}
            </div>
            <div className={styles.heroAmount}>
              <AmountDisplay value={coast.patrimonio ?? 0} />
            </div>
            <div className={styles.heroCaption}>patrimônio no Coast FIRE</div>
            <p className={styles.heroHint}>
              {mode === "contribution" && requiredContribution != null ? (
                <>
                  Para chegar lá aos {targetCoastAge} anos, o aporte mensal necessário é{" "}
                  <strong>
                    <AmountDisplay value={requiredContribution} />
                  </strong>
                  .{" "}
                </>
              ) : null}
              A partir daqui você não precisaria realizar novos aportes para atingir sua meta aos {retirement.idade}{" "}
              anos.
            </p>
          </>
        ) : reachedTarget ? (
          <>
            <div className={styles.heroEyebrow}>Sua meta</div>
            <div className={styles.heroAge}>
              {retirement.idade} anos · {retirement.ano}
            </div>
            <div className={styles.heroAmount}>
              <AmountDisplay value={retirement.patrimonio} />
            </div>
            <div className={styles.heroCaption}>patrimônio na aposentadoria</div>
            <p className={styles.heroHint}>
              Com esses aportes você chega à meta aos {retirement.idade} anos, mas ainda precisaria contribuir até lá.
              O Coast FIRE é o momento anterior, em que o patrimônio já cresceria sozinho até a aposentadoria.
            </p>
          </>
        ) : (
          <>
            <div className={styles.heroEyebrow}>Seu Coast FIRE</div>
            <div className={styles.heroAge}>Ainda fora do Coast FIRE</div>
            <p className={styles.heroHint}>
              Com o aporte atual, o patrimônio não chega à meta de <AmountDisplay value={simulation.patrimonioAlvo} />{" "}
              aos {retirement.idade} anos. Aumente o aporte ou use o modo “Quanto aportar”.
            </p>
          </>
        )}
      </section>

      <div className={styles.metricsGrid}>
        <article className={styles.metricCard}>
          <DashboardSectionTitle icon={PiggyBank} iconSize={14}>
            Patrimônio na aposentadoria
          </DashboardSectionTitle>
          <div className={styles.metricValue}>
            <AmountDisplay value={retirement.patrimonio} />
          </div>
          <div className={styles.metricMeta}>
            {retirement.ano} · {retirement.idade} anos
          </div>
        </article>
        <article className={styles.metricCard}>
          <DashboardSectionTitle icon={Wallet} iconSize={14}>
            Renda mensal projetada
          </DashboardSectionTitle>
          <div className={styles.metricValue}>
            <AmountDisplay value={retirement.rendaMensal} />
          </div>
          <div className={styles.metricMeta}>
            ≈ {retirement.salariosMinimos.toLocaleString("pt-BR")} salários mínimos
          </div>
        </article>
        <article className={styles.metricCard}>
          <DashboardSectionTitle icon={Target} iconSize={14}>
            Patrimônio alvo
          </DashboardSectionTitle>
          <div className={styles.metricValue}>
            <AmountDisplay value={simulation.patrimonioAlvo} />
          </div>
          <div className={styles.metricMeta}>
            {formatCurrency(simulation.rendaMensalDesejada)}/mês na aposentadoria
          </div>
        </article>
      </div>

      <div className={styles.split}>
        <section className={styles.panel}>
          <div className={styles.panelHeader}>
            <h2 className={styles.panelTitle}>Linha do tempo</h2>
            <p className={styles.panelSubtitle}>Evolução anual até a aposentadoria, com juros compostos.</p>
          </div>
          <CoastFireTimelineChart
            coastYear={coastedBeforeRetirement ? coast.ano : null}
            data={simulation.projecao}
            retirementYear={retirement.ano}
          />
          <div className={styles.milestones}>
            {milestones.map((item) => (
              <div className={styles.milestone} key={`${item.year}-${item.label}`}>
                <span className={styles.milestoneDot} />
                <div className={styles.milestoneYear}>{item.year}</div>
                <div className={cn(styles.milestoneAmount, "finansee-amount")}>{formatMilestoneAmount(item.amount)}</div>
                <div className={styles.milestoneLabel}>{item.label}</div>
              </div>
            ))}
          </div>
        </section>

        <section className={styles.panel}>
          <div className={styles.panelHeader}>
            <h2 className={styles.panelTitle}>Aportes e rendimentos</h2>
            <p className={styles.panelSubtitle}>Como o juros composto entra no patrimônio da aposentadoria.</p>
          </div>
          <div className={styles.breakdown}>
            <div className={styles.breakdownRow}>
              <span>Patrimônio total</span>
              <strong>
                <AmountDisplay value={retirement.patrimonio} />
              </strong>
            </div>
            <div className={styles.breakdownRow}>
              <span>Total aportado</span>
              <strong>
                <AmountDisplay value={retirement.totalAportado} />
              </strong>
            </div>
            <div className={styles.breakdownRow}>
              <span>Rendimentos</span>
              <strong>
                <AmountDisplay value={retirement.totalRendimentos} />
              </strong>
            </div>
          </div>
        </section>
      </div>

      <section className={styles.panel}>
        <div className={styles.panelHeader}>
          <h2 className={styles.panelTitle}>Cenários</h2>
          <p className={styles.panelSubtitle}>
            Conservador e otimista aplicam ±2 p.p. sobre a taxa real que você definiu (
            {returnRate.toLocaleString("pt-BR")}%), para ilustrar a incerteza — não são previsões.
          </p>
        </div>
        <div className={styles.scenarios}>
          {simulation.cenarios.map((scenario) => (
            <article className={styles.scenarioCard} data-active={scenario.id === "base"} key={scenario.id}>
              <DashboardSectionTitle icon={scenario.id === "base" ? Flame : TrendingUp} iconSize={14}>
                {scenario.rotulo} · {scenario.taxaRetornoPercent.toLocaleString("pt-BR")}%
              </DashboardSectionTitle>
              <div className={styles.metricValue}>
                {scenario.coastFire.atingido &&
                scenario.coastFire.idade != null &&
                scenario.coastFire.idade < scenario.aposentadoria.idade
                  ? `${scenario.coastFire.idade} anos · ${scenario.coastFire.ano}`
                  : scenario.aposentadoria.patrimonio + 0.01 >= simulation.patrimonioAlvo
                    ? `Aos ${scenario.aposentadoria.idade}, com aportes`
                    : "Não atinge"}
              </div>
              <div className={styles.metricMeta}>
                Aposentadoria: <AmountDisplay value={scenario.aposentadoria.patrimonio} />
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.panel}>
        <button className={styles.assumptionsToggle} onClick={onToggleAssumptions} type="button">
          <DashboardSectionTitle icon={Info}>Como calculamos?</DashboardSectionTitle>
          <ChevronDown
            className={cn("size-4 text-muted-foreground transition-transform", !assumptionsOpen && "-rotate-90")}
          />
        </button>
        {assumptionsOpen ? (
          <dl className={styles.assumptionsList}>
            <div>
              <dt>Patrimônio investido atual</dt>
              <dd>
                <AmountDisplay value={resource.patrimonioInvestido} />
              </dd>
            </div>
            <div>
              <dt>Reserva de emergência (excluída)</dt>
              <dd>
                <AmountDisplay value={resource.reservaEmergencia} />
              </dd>
            </div>
            <div>
              <dt>Aporte mensal</dt>
              <dd>
                <AmountDisplay
                  value={mode === "contribution" ? (requiredContribution ?? 0) : resource.plano.monthlyContribution}
                />
              </dd>
            </div>
            {resource.reservaCompleta === false ? (
              <div>
                <dt>Aportes em investimentos</dt>
                <dd>
                  {resource.mesesAteAportesEmInvestimentos
                    ? `Depois de ${resource.mesesAteAportesEmInvestimentos} ${
                        resource.mesesAteAportesEmInvestimentos === 1 ? "mês" : "meses"
                      } na reserva`
                    : "Depois de completar a reserva"}
                </dd>
              </div>
            ) : null}
            <div>
              <dt>Taxa de retorno real</dt>
              <dd>{returnRate.toLocaleString("pt-BR")}% a.a.</dd>
            </div>
            <div>
              <dt>Rendimento do patrimônio</dt>
              <dd>
                {withdrawalRate.toLocaleString("pt-BR")}% ao ano
                {resource.selic
                  ? ` · Selic ${resource.selic.valor.toLocaleString("pt-BR")}%`
                  : ""}
              </dd>
            </div>
            <div>
              <dt>Renda dos investimentos hoje</dt>
              <dd>
                <AmountDisplay
                  value={(resource.patrimonioInvestido * withdrawalRate) / 100 / 12}
                />
                /mês
              </dd>
            </div>
            <div>
              <dt>Patrimônio alvo</dt>
              <dd>
                <AmountDisplay value={simulation.patrimonioAlvo} />
              </dd>
            </div>
            <div>
              <dt>Anos até a aposentadoria</dt>
              <dd>{retirement.idade - (resource.idadeAtual ?? retirement.idade)}</dd>
            </div>
            <div>
              <dt>Salário mínimo utilizado</dt>
              <dd>
                <AmountDisplay value={resource.salarioMinimo.valor} />
              </dd>
            </div>
            <div>
              <dt>Atualização do salário mínimo</dt>
              <dd>{formatDate(resource.salarioMinimo.consultadoEm)}</dd>
            </div>
            <div>
              <dt>Fonte</dt>
              <dd>{resource.salarioMinimo.fonte}</dd>
            </div>
          </dl>
        ) : null}
      </section>
    </>
  );
}
