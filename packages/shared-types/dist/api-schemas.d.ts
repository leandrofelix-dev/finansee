/**
 * Tipos das entidades retornadas pela API (campos PT-BR).
 * Mantidos manualmente em sincronia com `api/src/http/routes/v1/openapi-schemas.ts`.
 * Geração automática opcional: `npm run openapi:types -w finances-api`.
 */
export type TipoRecorrenciaApi = "NENHUMA" | "SEMANAL" | "QUINZENAL" | "MENSAL" | "ANUAL";
export type FormaPagamentoApi = "DINHEIRO" | "CARTAO";
export type TipoMovimentacaoApi = "ENTRADA" | "SAIDA";
export type StatusFaturaApi = "ABERTA" | "FECHADA" | "PAGA";
export type TipoNotificacaoApi = "PAGAMENTO" | "RECEBIMENTO";
export type MomentoNotificacaoApi = "ANTECIPADO" | "NO_DIA";
export type NotificationRecursoTipoApi = "income" | "fixed_expense" | "invoice" | "installment" | "debt";
export type Categoria = {
    id: string;
    nome: string;
    cor: string;
    icone: string;
    limiteMaximo?: number | null;
    /** Total de vínculos (movimentações, fixas, parceladas, dívidas). */
    usoCount?: number;
    usuarioId: string;
    criadoEm: string;
    atualizadoEm: string;
};
export type Cartao = {
    id: string;
    nome: string;
    limite: number;
    diaFechamento: number;
    diaVencimento: number;
    cor: string;
    usuarioId: string;
    criadoEm: string;
    atualizadoEm: string;
};
export type Entrada = {
    id: string;
    descricao: string;
    observacoes?: string | null;
    valor: number;
    recorrente: boolean;
    tipoRecorrencia: TipoRecorrenciaApi;
    diaRecorrencia?: number | null;
    mesRecorrencia?: number | null;
    data: string;
    dataFim?: string | null;
    quantidadeRecorrencias?: number | null;
    usuarioId: string;
    criadoEm: string;
    atualizadoEm: string;
    recurrenceLabel?: string;
};
export type Parcela = {
    numero: number;
    pago: boolean;
    mes: number;
    ano: number;
    faturaCartaoId?: string | null;
};
export type ParcelaPersistida = {
    id: string;
    compraParceladaId: string;
    numero: number;
    valor: string;
    dataCobranca: string;
    faturaCartaoId?: string | null;
    pago: boolean;
    pagoEm?: string | null;
    criadoEm: string;
    atualizadoEm: string;
};
export type CompraParcelada = {
    id: string;
    descricao: string;
    valorTotal: number;
    quantidadeParcelas: number;
    parcelaInicial: number;
    valorParcela: number;
    dataInicio: string;
    formaPagamento: FormaPagamentoApi;
    descricaoFormaPagamento?: string | null;
    cartaoId?: string | null;
    cartao?: Cartao | null;
    categoriaId: string;
    categoria?: Categoria;
    usuarioId: string;
    criadoEm: string;
    atualizadoEm: string;
    parcelas?: Parcela[];
};
export type FaturaCartao = {
    id: string;
    cartaoId: string;
    cartao?: Cartao;
    usuarioId: string;
    mes: number;
    ano: number;
    valorReal: number;
    valorEsperado?: number | null;
    valorRealManual: boolean;
    valorEsperadoAtualizadoEm?: string | null;
    status: StatusFaturaApi;
    criadoEm: string;
    atualizadoEm: string;
};
export type Movimentacao = {
    id: string;
    descricao: string;
    valor: number;
    data: string;
    tipo: TipoMovimentacaoApi;
    categoriaId?: string | null;
    categoria?: Categoria | null;
    cartaoId?: string | null;
    cartao?: Cartao | null;
    compraParceladaId?: string | null;
    usuarioId: string;
    criadoEm: string;
    atualizadoEm: string;
};
export type Notificacao = {
    id: string;
    usuarioId: string;
    tipo: TipoNotificacaoApi;
    momento: MomentoNotificacaoApi;
    titulo: string;
    mensagem: string;
    recursoTipo: NotificationRecursoTipoApi;
    recursoId: string;
    dataReferencia: string;
    valor?: number | null;
    href?: string | null;
    lida: boolean;
    lidaEm?: string | null;
    dispensada: boolean;
    criadoEm: string;
    atualizadoEm: string;
};
//# sourceMappingURL=api-schemas.d.ts.map