import type { TipoMovimentacao, TipoRecorrencia, StatusFatura, FormaPagamento, TipoNotificacao, MomentoNotificacao } from "@finances/shared-types";
import type { CashflowPoint } from "@/components/organismos/dashboard/CashflowChart";
import type { InstallmentParcel } from "@/lib/installment-progress";
import type { PaymentMethod } from "@/lib/payment-method";
import type { CrudResourceKey } from "@finances/shared-types";
import type { Action, Link } from "@/types/hateoas";

export type Categoria = {
  id: string;
  nome: string;
  cor: string;
  icone: string;
  limiteMaximo?: number | null;
  /** Total de vínculos (movimentações, fixas, parceladas, dívidas). */
  usoCount?: number;
};

/** @deprecated Use Categoria */
export type Category = Categoria;

export type Cartao = {
  id: string;
  nome: string;
  limite: number;
  diaFechamento: number;
  diaVencimento: number;
  cor: string;
};

/** @deprecated Use Cartao */
export type Card = Cartao;

export type Entrada = {
  id: string;
  descricao: string;
  observacoes?: string | null;
  valor: number;
  recorrente: boolean;
  recurrenceLabel?: string;
  tipoRecorrencia?: TipoRecorrencia;
  diaRecorrencia?: number | null;
  mesRecorrencia?: number | null;
  quantidadeRecorrencias?: number | null;
  data: string;
  dataFim?: string | null;
};

/** @deprecated Use Entrada */
export type Income = Entrada;

export type DespesaFixa = {
  id: string;
  descricao: string;
  valor: number;
  margemVariacao: number;
  diaVencimento: number;
  recurrenceLabel?: string;
  tipoRecorrencia?: Exclude<TipoRecorrencia, "NENHUMA">;
  diaRecorrencia?: number | null;
  mesRecorrencia?: number | null;
  categoriaId: string;
  categoria: Categoria;
  dataInicio: string;
  dataFim?: string | null;
  ativo: boolean;
  reservaEmergencia?: boolean;
  pagamentos?: Array<{
    id: string;
    pago: boolean;
    mes: number;
    ano: number;
    pagoEm?: string | null;
  }>;
};

/** @deprecated Use DespesaFixa */
export type FixedExpense = DespesaFixa;

export type CompraParcelada = {
  id: string;
  descricao: string;
  valorTotal: number;
  quantidadeParcelas: number;
  parcelaInicial: number;
  valorParcela: number;
  dataInicio: string;
  formaPagamento: PaymentMethod | FormaPagamento;
  descricaoFormaPagamento?: string | null;
  cartaoId?: string | null;
  cartao?: Cartao | null;
  categoriaId: string;
  categoria: Categoria;
  parcelas?: InstallmentParcel[];
};

/** @deprecated Use CompraParcelada */
export type Installment = CompraParcelada;

export type Movimentacao = {
  id: string;
  descricao: string;
  valor: number;
  tipo: TipoMovimentacao;
  data: string;
  categoriaId?: string | null;
  categoria?: Categoria | null;
  cartaoId?: string | null;
  cartao?: Cartao | null;
  compraParceladaId?: string | null;
};

/** @deprecated Use Movimentacao */
export type Transaction = Movimentacao;

export type Divida = {
  id: string;
  descricao: string;
  valor: number;
  recorrente: boolean;
  data: string;
  diaVencimento?: number | null;
  categoriaId?: string | null;
  categoria?: Categoria | null;
  dataFim?: string | null;
  pago: boolean;
  pagamentos?: Array<{ mes: number; ano: number; pago: boolean }>;
};

/** @deprecated Use Divida */
export type Debt = Divida;

export type Fatura = {
  id: string;
  cartaoId: string;
  mes: number;
  ano: number;
  valorReal: number;
  valorEsperado?: number | null;
  valorRealManual?: boolean;
  status: StatusFatura;
  cartao: Cartao;
};

/** @deprecated Use Fatura */
export type Invoice = Fatura;

export type AlocacaoCategoria = {
  id: string;
  nome: string;
  cor: string;
  meta: number;
  gasto: number;
  comprometido: number;
  restante: number | null;
  limiteDiario: number | null;
  uso: number;
};

/** @deprecated Use AlocacaoCategoria */
export type CategoryAllocation = AlocacaoCategoria;

export type PosicaoPatrimonial = {
  id: string;
  descricao: string;
  valor: number;
  tipo: "RESERVA_EMERGENCIA" | "OUTRO_INVESTIMENTO";
};

export type MovimentoPatrimonial = {
  id: string;
  escopo: "RESERVA_EMERGENCIA" | "OUTRO_INVESTIMENTO";
  tipo: "APORTE" | "RETIRADA" | "AJUSTE_INICIAL";
  valor: number;
  data: string;
  descricao: string;
};

export type ReserveEvolutionPoint = {
  data: string;
  mes: string;
  saldo: number;
  label?: string;
  variacao?: number;
};

export type InvestmentPositionSummary = {
  id: string;
  descricao: string;
  valor: number;
};

export type Advice = {
  diasRestantes: number;
  diasPeriodo: number;
  gastoDiarioSaudavel: number;
  periodo?: {
    inicio: string;
    fim: string;
    rotulo: string;
    diaInicio: number;
  };
  passosFluxo?: Array<{
    id: string;
    rotulo: string;
    concluido: boolean;
    dica?: string;
    valor?: number;
  }>;
  totais: {
    rendaDisponivel: number;
    rendaAteHoje: number;
    rendasRestantes: number;
    fixosProjetados: number;
    fixosPagos: number;
    fixosRestantes: number;
    parcelamentosProjetados: number;
    parcelamentoRestante: number;
    dividasProjetadas: number;
    faturasProjetadas: number;
    saidasAteHoje: number;
    saidasPeriodo: number;
    saldoAtual: number;
    saldoFimMes: number;
    disponivelDiversos?: number;
    limiteDiarioDiversos?: number;
    diversosGastosAteHoje?: number;
    reservaEmergencia?: number;
    outrosInvestimentos?: number;
    totalPatrimonio?: number;
    metaReservaMeses?: number;
    metaReservaMargemPercent?: number;
    metaReservaBaseMensal?: number;
    metaReservaFixosEssenciais?: number;
    metaReservaValor?: number;
    metaReservaProgresso?: number;
    metaReservaFaltante?: number;
    aporteMensalReserva?: number;
    aporteMensalInvestimentos?: number;
    mesesAteReservaCompleta?: number | null;
  };
  alocacoesCategorias: AlocacaoCategoria[];
  fluxoMensal?: CashflowPoint[];
  evolucaoReserva?: {
    saldoAtual: number;
    pontos: ReserveEvolutionPoint[];
  };
  investimentos?: InvestmentPositionSummary[];
};

export type DashboardTab =
  | "overview"
  | "cards"
  | "categories"
  | "incomes"
  | "fixed"
  | "transactions"
  | "installments"
  | "invoices"
  | "debts";

export type CrudResource = Exclude<DashboardTab, "overview">;

export type DashboardDataState = {
  advice: Advice | null;
  cards: Cartao[];
  categories: Categoria[];
  incomes: Entrada[];
  fixedExpenses: DespesaFixa[];
  installments: CompraParcelada[];
  transactions: Movimentacao[];
  debts: Divida[];
  invoices: Fatura[];
  reserveMovements: MovimentoPatrimonial[];
};

export const RESOURCE_DATA_KEY = {
  cards: "cards",
  categories: "categories",
  incomes: "incomes",
  fixed: "fixedExpenses",
  transactions: "transactions",
  installments: "installments",
  invoices: "invoices",
  debts: "debts",
} as const satisfies Record<CrudResource, keyof DashboardDataState>;

export const emptyDashboardData: DashboardDataState = {
  advice: null,
  cards: [],
  categories: [],
  incomes: [],
  fixedExpenses: [],
  installments: [],
  transactions: [],
  debts: [],
  invoices: [],
  reserveMovements: [],
};

export type CollectionLinksState = Record<CrudResourceKey, Record<string, Link>>;

export const emptyCollectionLinks: CollectionLinksState = {
  cards: {},
  categories: {},
  incomes: {},
  fixed: {},
  transactions: {},
  installments: {},
  invoices: {},
  debts: {},
  patrimony: {},
};

export type Notificacao = {
  id: string;
  usuarioId: string;
  tipo: TipoNotificacao;
  momento: MomentoNotificacao;
  titulo: string;
  mensagem: string;
  recursoTipo: "income" | "fixed_expense" | "invoice" | "installment" | "debt";
  recursoId: string;
  dataReferencia: string;
  valor?: number | null;
  href?: string | null;
  lida: boolean;
  lidaEm?: string | null;
  dispensada: boolean;
  criadoEm: string;
  atualizadoEm: string;
  _links?: Record<string, Link>;
  _actions?: Action[];
};

export type RateQuote = {
  valor: number;
  consultadoEm: string;
  vigencia: string | null;
  fonte: string;
  fallback: boolean;
};

export type MinimumWageQuote = RateQuote;

export type CoastFirePoint = {
  atingido: boolean;
  jaAtingido: boolean;
  ano: number | null;
  idade: number | null;
  patrimonio: number | null;
};

export type CoastFireRetirementPoint = {
  ano: number;
  idade: number;
  patrimonio: number;
  rendaMensal: number;
  salariosMinimos: number;
  totalAportado: number;
  totalRendimentos: number;
};

export type CoastFireProjectionYear = {
  year: number;
  age: number;
  patrimonioInicial: number;
  aportes: number;
  rendimentos: number;
  patrimonioFinal: number;
  aportando: boolean;
  coastFire: boolean;
  aposentadoria: boolean;
  aportesAcumulados: number;
  rendimentosAcumulados: number;
};

export type CoastFireScenarioSummary = {
  id: "conservador" | "base" | "otimista";
  rotulo: string;
  taxaRetornoPercent: number;
  coastFire: CoastFirePoint;
  aposentadoria: CoastFireRetirementPoint;
};

export type CoastFireSimulation = {
  patrimonioAlvo: number;
  rendaMensalDesejada: number;
  salariosMinimosDesejados: number;
  coastFire: CoastFirePoint;
  aposentadoria: CoastFireRetirementPoint;
  projecao: CoastFireProjectionYear[];
  aporteMensalNecessario: number | null;
  cenarios: CoastFireScenarioSummary[];
};

export type CoastFirePlan = {
  retirementAge: number;
  monthlyContribution: number;
  desiredMonthlyIncome: number;
  realReturnRatePercent: number;
  withdrawalRatePercent: number;
  targetCoastAge: number | null;
};

export type CoastFireResource = {
  birthDate: string | null;
  idadeAtual: number | null;
  patrimonioInvestido: number;
  reservaEmergencia: number;
  reservaCompleta?: boolean;
  mesesAteAportesEmInvestimentos?: number | null;
  salarioMinimo: MinimumWageQuote;
  selic: RateQuote;
  plano: CoastFirePlan;
  simulacao: CoastFireSimulation | null;
};
