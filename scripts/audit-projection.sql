-- Auditoria da projeção financeira (SQL puro — cole no DBeaver/pgAdmin/psql).
-- Usuário: eu@leandrofelix.dev.br
WITH params AS (
  SELECT
    u.id AS usuario_id,
    u.email,
    GREATEST(1, LEAST(31, u."financialPeriodStartDay")) AS start_day,
    CURRENT_DATE AS ref_date,
    CURRENT_DATE AS today
  FROM "user" u
  WHERE u.email = 'eu@leandrofelix.dev.br'
),
month_candidate AS (
  SELECT
    p.*,
    make_date(
      EXTRACT(YEAR FROM p.ref_date)::int,
      EXTRACT(MONTH FROM p.ref_date)::int,
      LEAST(
        p.start_day,
        EXTRACT(
          DAY FROM (date_trunc('month', p.ref_date::timestamp) + interval '1 month - 1 day')
        )::int
      )
    ) AS candidate_start
  FROM params p
),
period_start AS (
  SELECT
    mc.*,
    CASE
      WHEN mc.ref_date >= mc.candidate_start THEN mc.candidate_start
      ELSE make_date(
        EXTRACT(YEAR FROM (mc.candidate_start - interval '1 month'))::int,
        EXTRACT(MONTH FROM (mc.candidate_start - interval '1 month'))::int,
        LEAST(
          mc.start_day,
          EXTRACT(
            DAY FROM (
              date_trunc('month', mc.candidate_start - interval '1 month')
              + interval '1 month - 1 day'
            )
          )::int
        )
      )
    END AS period_start
  FROM month_candidate mc
),
period AS (
  SELECT
    ps.*,
    make_date(
      EXTRACT(YEAR FROM (ps.period_start + interval '1 month'))::int,
      EXTRACT(MONTH FROM (ps.period_start + interval '1 month'))::int,
      LEAST(
        ps.start_day,
        EXTRACT(
          DAY FROM (
            date_trunc('month', ps.period_start + interval '1 month')
            + interval '1 month - 1 day'
          )
        )::int
      )
    ) AS next_period_start
  FROM period_start ps
),
period_final AS (
  SELECT
    usuario_id,
    email,
    start_day,
    ref_date,
    today,
    period_start,
    (next_period_start - interval '1 day')::date AS period_end,
    EXTRACT(MONTH FROM period_start)::int AS payment_mes,
    EXTRACT(YEAR FROM period_start)::int AS payment_ano
  FROM period
),
entradas AS (
  SELECT
    e.id,
    e.descricao,
    e.valor::numeric AS valor,
    e.recorrente,
    e.tipo_recorrencia,
    e.dia_recorrencia,
    e.mes_recorrencia,
    e.data::date AS data,
    e.data_fim::date AS data_fim,
    e.quantidade_recorrencias
  FROM entrada e
  JOIN period_final pf ON pf.usuario_id = e.usuario_id
  WHERE
    (
      e.recorrente = true
      AND e.data::date <= pf.period_end
      AND (e.data_fim IS NULL OR e.data_fim::date >= pf.period_start)
    )
    OR (
      e.recorrente = false
      AND e.data::date BETWEEN pf.period_start AND pf.period_end
    )
  ORDER BY e.data
),
movimentacoes AS (
  SELECT
    m.id,
    m.descricao,
    m.valor::numeric AS valor,
    m.tipo,
    m.data::date AS data,
    m.categoria_id,
    m.cartao_id,
    c.nome AS cartao_nome,
    m.compra_parcelada_id,
    m.data::date <= pf.today AS ate_hoje,
    m.compra_parcelada_id IS NULL AS avulsa,
    m.cartao_id IS NOT NULL AS no_cartao
  FROM movimentacao m
  JOIN period_final pf ON pf.usuario_id = m.usuario_id
  LEFT JOIN cartao c ON c.id = m.cartao_id
  WHERE m.data::date BETWEEN pf.period_start AND pf.period_end
  ORDER BY m.data DESC, m.descricao
),
despesas_fixas AS (
  SELECT
    df.id,
    df.descricao,
    df.valor,
    df.tipo_recorrencia,
    df.dia_vencimento,
    df.dia_recorrencia,
    df.data_inicio::date AS data_inicio,
    df.data_fim::date AS data_fim,
    df.reserva_emergencia,
    df.ativo,
    cat.nome AS categoria,
    pdf.pago AS pago_no_periodo,
    pdf.pago_em::date AS pago_em
  FROM despesa_fixa df
  JOIN period_final pf ON pf.usuario_id = df.usuario_id
  JOIN categoria cat ON cat.id = df.categoria_id
  LEFT JOIN pagamento_despesa_fixa pdf
    ON pdf.despesa_fixa_id = df.id
   AND pdf.mes = pf.payment_mes
   AND pdf.ano = pf.payment_ano
  WHERE
    df.ativo = true
    AND df.data_inicio::date <= pf.period_end
    AND (df.data_fim IS NULL OR df.data_fim::date >= pf.period_start)
  ORDER BY df.descricao
),
compras_parceladas AS (
  SELECT
    cp.id,
    cp.descricao,
    cp.valor_total::numeric AS valor_total,
    cp.valor_parcela::numeric AS valor_parcela,
    cp.quantidade_parcelas,
    cp.parcela_inicial,
    cp.data_inicio::date AS data_inicio,
    cp.forma_pagamento,
    cp.descricao_forma_pagamento,
    cp.cartao_id,
    cart.nome AS cartao_nome,
    cat.nome AS categoria
  FROM compra_parcelada cp
  JOIN period_final pf ON pf.usuario_id = cp.usuario_id
  LEFT JOIN cartao cart ON cart.id = cp.cartao_id
  JOIN categoria cat ON cat.id = cp.categoria_id
  ORDER BY cp.data_inicio DESC, cp.descricao
),
pagamentos_parcela AS (
  SELECT
    pp.compra_parcelada_id,
    cp.descricao,
    cp.forma_pagamento,
    pp.numero_parcela,
    pp.pago,
    pp.pago_em::date AS pago_em
  FROM pagamento_parcela pp
  JOIN compra_parcelada cp ON cp.id = pp.compra_parcelada_id
  JOIN period_final pf ON pf.usuario_id = cp.usuario_id
  WHERE pp.pago = true
  ORDER BY cp.descricao, pp.numero_parcela
),
parcelas AS (
  SELECT
    p.id,
    cp.descricao AS compra,
    cp.forma_pagamento,
    cart.nome AS cartao,
    p.numero,
    p.valor::numeric AS valor,
    p.data_cobranca::date AS data_cobranca,
    p.pago,
    p.fatura_cartao_id,
    f.mes AS fatura_mes,
    f.ano AS fatura_ano
  FROM parcela p
  JOIN compra_parcelada cp ON cp.id = p.compra_parcelada_id
  JOIN period_final pf ON pf.usuario_id = cp.usuario_id
  LEFT JOIN cartao cart ON cart.id = cp.cartao_id
  LEFT JOIN fatura_cartao f ON f.id = p.fatura_cartao_id
  ORDER BY p.data_cobranca, cp.descricao, p.numero
),
faturas AS (
  SELECT
    f.id,
    cart.nome AS cartao,
    cart.dia_vencimento,
    cart.dia_fechamento,
    f.mes,
    f.ano,
    f.valor_real,
    f.valor_esperado,
    f.valor_real_manual,
    f.status,
    CASE
      WHEN f.valor_real_manual THEN f.valor_real
      ELSE COALESCE(f.valor_esperado, f.valor_real)
    END AS valor_efetivo,
    make_date(
      f.ano,
      f.mes,
      LEAST(
        cart.dia_vencimento,
        EXTRACT(
          DAY FROM (
            date_trunc('month', make_date(f.ano, f.mes, 1)::timestamp)
            + interval '1 month - 1 day'
          )
        )::int
      )
    ) AS vencimento,
    make_date(
      f.ano,
      f.mes,
      LEAST(
        cart.dia_vencimento,
        EXTRACT(
          DAY FROM (
            date_trunc('month', make_date(f.ano, f.mes, 1)::timestamp)
            + interval '1 month - 1 day'
          )
        )::int
      )
    ) BETWEEN pf.period_start AND pf.period_end AS vencimento_calendario,
    (
      make_date(f.ano, f.mes, 1) <= pf.period_end
      AND (make_date(f.ano, f.mes, 1) + interval '1 month - 1 day')::date >= pf.period_start
    ) AS vence_no_periodo
  FROM fatura_cartao f
  JOIN period_final pf ON pf.usuario_id = f.usuario_id
  JOIN cartao cart ON cart.id = f.cartao_id
  ORDER BY f.ano DESC, f.mes DESC, cart.nome
),
dividas AS (
  SELECT
    d.id,
    d.descricao,
    d.valor,
    d.recorrente,
    d.data::date AS data,
    d.data_fim::date AS data_fim,
    d.pago,
    cat.nome AS categoria
  FROM divida d
  JOIN period_final pf ON pf.usuario_id = d.usuario_id
  LEFT JOIN categoria cat ON cat.id = d.categoria_id
  WHERE
    d.pago = false
    AND (
      (
        d.recorrente = false
        AND d.data::date BETWEEN pf.period_start AND pf.period_end
      )
      OR (
        d.recorrente = true
        AND d.data::date <= pf.period_end
        AND (d.data_fim IS NULL OR d.data_fim::date >= pf.period_start)
      )
    )
  ORDER BY d.data, d.descricao
),
resumo_mov AS (
  SELECT
    COALESCE(SUM(CASE WHEN m.tipo = 'ENTRADA' AND m.ate_hoje THEN m.valor END), 0) AS entradas_avulsas_ate_hoje,
    COALESCE(SUM(CASE WHEN m.tipo = 'ENTRADA' AND NOT m.ate_hoje THEN m.valor END), 0) AS entradas_avulsas_futuras,
    COALESCE(SUM(CASE WHEN m.tipo = 'SAIDA' AND m.ate_hoje THEN m.valor END), 0) AS saidas_movimentacao_ate_hoje,
    COALESCE(SUM(CASE WHEN m.tipo = 'SAIDA' AND m.ate_hoje AND m.compra_parcelada_id IS NULL THEN m.valor END), 0) AS avulsos_ate_hoje,
    COALESCE(SUM(CASE WHEN m.tipo = 'SAIDA' AND m.ate_hoje AND m.compra_parcelada_id IS NOT NULL THEN m.valor END), 0) AS parcelas_via_movimentacao_ate_hoje,
    COALESCE(SUM(CASE WHEN m.tipo = 'SAIDA' AND m.ate_hoje AND m.cartao_id IS NOT NULL THEN m.valor END), 0) AS saidas_no_cartao_via_movimentacao
  FROM movimentacoes m
),
resumo_fixos AS (
  SELECT
    COALESCE(SUM(df.valor), 0) AS fixos_valor_cadastrado,
    COALESCE(SUM(CASE WHEN df.pago_no_periodo THEN df.valor END), 0) AS fixos_marcados_pagos
  FROM despesas_fixas df
),
resumo_faturas AS (
  SELECT
    COALESCE(SUM(CASE WHEN f.vence_no_periodo AND f.status <> 'PAGA' THEN f.valor_efetivo END), 0) AS faturas_efetivas_no_periodo,
    COALESCE(SUM(CASE WHEN f.vence_no_periodo AND f.status <> 'PAGA' THEN f.valor_real END), 0) AS faturas_valor_real_no_periodo,
    COUNT(*) FILTER (WHERE f.vence_no_periodo AND f.status <> 'PAGA') AS qtd_faturas_no_periodo
  FROM faturas f
),
resumo_parcelas_cash AS (
  SELECT
    COALESCE(SUM(p.valor) FILTER (
      WHERE cp.forma_pagamento = 'DINHEIRO'
        AND p.data_cobranca BETWEEN pf.period_start AND pf.period_end
    ), 0) AS parcelas_cash_cobranca_no_periodo,
    COALESCE(SUM(p.valor) FILTER (
      WHERE cp.forma_pagamento = 'DINHEIRO'
        AND p.pago = true
        AND p.data_cobranca BETWEEN pf.period_start AND pf.period_end
        AND p.data_cobranca <= pf.today
    ), 0) AS parcelas_cash_pagas_ate_hoje
  FROM parcela p
  JOIN compra_parcelada cp ON cp.id = p.compra_parcelada_id
  JOIN period_final pf ON pf.usuario_id = cp.usuario_id
),
resumo_dividas AS (
  SELECT COALESCE(SUM(d.valor), 0) AS dividas_no_periodo
  FROM dividas d
)
SELECT jsonb_pretty(
  jsonb_build_object(
    'config', (
      SELECT jsonb_build_object(
        'usuario_id', pf.usuario_id,
        'email', pf.email,
        'dia_inicio_periodo', pf.start_day,
        'hoje', pf.today,
        'periodo_inicio', pf.period_start,
        'periodo_fim', pf.period_end,
        'payment_key', jsonb_build_object('mes', pf.payment_mes, 'ano', pf.payment_ano)
      )
      FROM period_final pf
    ),
    'resumo_sql_aproximado', (
      SELECT jsonb_build_object(
        'entradas_avulsas_ate_hoje', rm.entradas_avulsas_ate_hoje,
        'entradas_avulsas_futuras', rm.entradas_avulsas_futuras,
        'saidas_movimentacao_ate_hoje', rm.saidas_movimentacao_ate_hoje,
        'avulsos_fora_parcela_ate_hoje', rm.avulsos_ate_hoje,
        'parcelas_via_movimentacao_ate_hoje', rm.parcelas_via_movimentacao_ate_hoje,
        'saidas_no_cartao_via_movimentacao', rm.saidas_no_cartao_via_movimentacao,
        'fixos_valor_cadastrado', rf.fixos_valor_cadastrado,
        'fixos_marcados_pagos', rf.fixos_marcados_pagos,
        'faturas_efetivas_no_periodo_nao_pagas', rfa.faturas_efetivas_no_periodo,
        'qtd_faturas_no_periodo', rfa.qtd_faturas_no_periodo,
        'parcelas_cash_cobranca_no_periodo', rpc.parcelas_cash_cobranca_no_periodo,
        'parcelas_cash_pagas_ate_hoje', rpc.parcelas_cash_pagas_ate_hoje,
        'dividas_no_periodo', rd.dividas_no_periodo
      )
      FROM resumo_mov rm
      CROSS JOIN resumo_fixos rf
      CROSS JOIN resumo_faturas rfa
      CROSS JOIN resumo_parcelas_cash rpc
      CROSS JOIN resumo_dividas rd
    ),
    'nota', 'Entradas recorrentes exigem cálculo JS (recurrence). Compare também data.totais do GET /api/v1/dashboard.',
    'entradas', COALESCE((SELECT jsonb_agg(to_jsonb(e)) FROM entradas e), '[]'::jsonb),
    'movimentacoes', COALESCE((SELECT jsonb_agg(to_jsonb(m)) FROM movimentacoes m), '[]'::jsonb),
    'despesas_fixas', COALESCE((SELECT jsonb_agg(to_jsonb(df)) FROM despesas_fixas df), '[]'::jsonb),
    'compras_parceladas', COALESCE((SELECT jsonb_agg(to_jsonb(cp)) FROM compras_parceladas cp), '[]'::jsonb),
    'pagamentos_parcela', COALESCE((SELECT jsonb_agg(to_jsonb(pp)) FROM pagamentos_parcela pp), '[]'::jsonb),
    'parcelas', COALESCE((SELECT jsonb_agg(to_jsonb(p)) FROM parcelas p), '[]'::jsonb),
    'faturas', COALESCE((SELECT jsonb_agg(to_jsonb(f)) FROM faturas f), '[]'::jsonb),
    'dividas', COALESCE((SELECT jsonb_agg(to_jsonb(d)) FROM dividas d), '[]'::jsonb)
  )
) AS auditoria_projecao;
