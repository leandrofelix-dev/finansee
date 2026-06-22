--
-- PostgreSQL database dump
--

\restrict jVPwXcc73z5IJFt0NTCwAeMgV3M0JechS4zmBilhbZUjV4P8EPDHdhKpTClxTqL

-- Dumped from database version 15.17
-- Dumped by pg_dump version 18.4 (Ubuntu 18.4-0ubuntu0.26.04.1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--

-- *not* creating schema, since initdb creates it


--
-- Name: SCHEMA public; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON SCHEMA public IS '';


--
-- Name: FormaPagamento; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."FormaPagamento" AS ENUM (
    'DINHEIRO',
    'CARTAO'
);


--
-- Name: StatusFatura; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."StatusFatura" AS ENUM (
    'ABERTA',
    'FECHADA',
    'PAGA'
);


--
-- Name: TipoMovimentacao; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."TipoMovimentacao" AS ENUM (
    'ENTRADA',
    'SAIDA'
);


--
-- Name: TipoRecorrencia; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."TipoRecorrencia" AS ENUM (
    'NENHUMA',
    'SEMANAL',
    'QUINZENAL',
    'MENSAL',
    'ANUAL'
);


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: _prisma_migrations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public._prisma_migrations (
    id character varying(36) NOT NULL,
    checksum character varying(64) NOT NULL,
    finished_at timestamp with time zone,
    migration_name character varying(255) NOT NULL,
    logs text,
    rolled_back_at timestamp with time zone,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    applied_steps_count integer DEFAULT 0 NOT NULL
);


--
-- Name: account; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.account (
    id text NOT NULL,
    "accountId" text NOT NULL,
    "providerId" text NOT NULL,
    "userId" text NOT NULL,
    "accessToken" text,
    "refreshToken" text,
    "idToken" text,
    "accessTokenExpiresAt" timestamp(3) without time zone,
    "refreshTokenExpiresAt" timestamp(3) without time zone,
    scope text,
    password text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: cartao; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cartao (
    id text NOT NULL,
    nome text NOT NULL,
    limite double precision NOT NULL,
    dia_fechamento integer NOT NULL,
    dia_vencimento integer NOT NULL,
    cor text NOT NULL,
    usuario_id text NOT NULL,
    criado_em timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    atualizado_em timestamp(3) without time zone NOT NULL
);


--
-- Name: categoria; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.categoria (
    id text NOT NULL,
    nome text NOT NULL,
    cor text NOT NULL,
    icone text NOT NULL,
    percentual_alocacao double precision,
    limite_maximo double precision,
    usuario_id text NOT NULL,
    criado_em timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    atualizado_em timestamp(3) without time zone NOT NULL
);


--
-- Name: compra_parcelada; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.compra_parcelada (
    id text NOT NULL,
    descricao text NOT NULL,
    valor_total numeric(15,2) NOT NULL,
    quantidade_parcelas integer NOT NULL,
    parcela_inicial integer DEFAULT 1 NOT NULL,
    valor_parcela numeric(15,2) NOT NULL,
    data_inicio timestamp(3) without time zone NOT NULL,
    cartao_id text,
    categoria_id text NOT NULL,
    usuario_id text NOT NULL,
    criado_em timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    atualizado_em timestamp(3) without time zone NOT NULL,
    forma_pagamento public."FormaPagamento" DEFAULT 'CARTAO'::public."FormaPagamento" NOT NULL,
    descricao_forma_pagamento text
);


--
-- Name: despesa_fixa; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.despesa_fixa (
    id text NOT NULL,
    descricao text NOT NULL,
    valor double precision NOT NULL,
    margem_variacao double precision DEFAULT 0.0 NOT NULL,
    dia_vencimento integer NOT NULL,
    tipo_recorrencia public."TipoRecorrencia" DEFAULT 'MENSAL'::public."TipoRecorrencia" NOT NULL,
    dia_recorrencia integer,
    mes_recorrencia integer,
    categoria_id text NOT NULL,
    data_inicio timestamp(3) without time zone NOT NULL,
    data_fim timestamp(3) without time zone,
    ativo boolean DEFAULT true NOT NULL,
    usuario_id text NOT NULL,
    criado_em timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    atualizado_em timestamp(3) without time zone NOT NULL,
    reserva_emergencia boolean DEFAULT false NOT NULL
);


--
-- Name: divida; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.divida (
    id text NOT NULL,
    descricao text NOT NULL,
    valor double precision NOT NULL,
    recorrente boolean DEFAULT false NOT NULL,
    data timestamp(3) without time zone NOT NULL,
    dia_vencimento integer,
    categoria_id text,
    data_fim timestamp(3) without time zone,
    pago boolean DEFAULT false NOT NULL,
    usuario_id text NOT NULL,
    criado_em timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    atualizado_em timestamp(3) without time zone NOT NULL
);


--
-- Name: entrada; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.entrada (
    id text NOT NULL,
    descricao text NOT NULL,
    valor numeric(15,2) NOT NULL,
    recorrente boolean DEFAULT false NOT NULL,
    tipo_recorrencia public."TipoRecorrencia" DEFAULT 'NENHUMA'::public."TipoRecorrencia" NOT NULL,
    dia_recorrencia integer,
    mes_recorrencia integer,
    data timestamp(3) without time zone NOT NULL,
    data_fim timestamp(3) without time zone,
    quantidade_recorrencias integer,
    usuario_id text NOT NULL,
    criado_em timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    atualizado_em timestamp(3) without time zone NOT NULL,
    observacoes text
);


--
-- Name: fatura_cartao; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.fatura_cartao (
    id text NOT NULL,
    cartao_id text NOT NULL,
    usuario_id text NOT NULL,
    mes integer NOT NULL,
    ano integer NOT NULL,
    valor_real double precision NOT NULL,
    status public."StatusFatura" DEFAULT 'ABERTA'::public."StatusFatura" NOT NULL,
    criado_em timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    atualizado_em timestamp(3) without time zone NOT NULL,
    valor_esperado double precision,
    valor_real_manual boolean DEFAULT false NOT NULL,
    valor_esperado_atualizado_em timestamp(3) without time zone
);


--
-- Name: movimentacao; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.movimentacao (
    id text NOT NULL,
    descricao text NOT NULL,
    valor numeric(15,2) NOT NULL,
    data timestamp(3) without time zone NOT NULL,
    tipo public."TipoMovimentacao" NOT NULL,
    categoria_id text,
    cartao_id text,
    compra_parcelada_id text,
    usuario_id text NOT NULL,
    criado_em timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    atualizado_em timestamp(3) without time zone NOT NULL
);


--
-- Name: pagamento_despesa_fixa; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pagamento_despesa_fixa (
    id text NOT NULL,
    despesa_fixa_id text NOT NULL,
    mes integer NOT NULL,
    ano integer NOT NULL,
    pago boolean DEFAULT false NOT NULL,
    pago_em timestamp(3) without time zone,
    criado_em timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    atualizado_em timestamp(3) without time zone NOT NULL
);


--
-- Name: pagamento_divida; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pagamento_divida (
    id text NOT NULL,
    divida_id text NOT NULL,
    mes integer NOT NULL,
    ano integer NOT NULL,
    pago boolean DEFAULT false NOT NULL,
    pago_em timestamp(3) without time zone,
    criado_em timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    atualizado_em timestamp(3) without time zone NOT NULL
);


--
-- Name: pagamento_parcela; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pagamento_parcela (
    id text NOT NULL,
    compra_parcelada_id text NOT NULL,
    numero_parcela integer NOT NULL,
    pago boolean DEFAULT false NOT NULL,
    pago_em timestamp(3) without time zone,
    criado_em timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    atualizado_em timestamp(3) without time zone NOT NULL
);


--
-- Name: parcela; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.parcela (
    id text NOT NULL,
    compra_parcelada_id text NOT NULL,
    numero integer NOT NULL,
    valor numeric(15,2) NOT NULL,
    data_cobranca timestamp(3) without time zone NOT NULL,
    fatura_cartao_id text,
    pago boolean DEFAULT false NOT NULL,
    pago_em timestamp(3) without time zone,
    criado_em timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    atualizado_em timestamp(3) without time zone NOT NULL
);


--
-- Name: session; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.session (
    id text NOT NULL,
    "expiresAt" timestamp(3) without time zone NOT NULL,
    token text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "ipAddress" text,
    "userAgent" text,
    "userId" text NOT NULL
);


--
-- Name: user; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."user" (
    id text NOT NULL,
    name text NOT NULL,
    email text NOT NULL,
    "emailVerified" boolean DEFAULT false NOT NULL,
    image text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "financialPeriodStartDay" integer DEFAULT 1 NOT NULL
);


--
-- Name: verification; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.verification (
    id text NOT NULL,
    identifier text NOT NULL,
    value text NOT NULL,
    "expiresAt" timestamp(3) without time zone NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Data for Name: _prisma_migrations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public._prisma_migrations (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count) FROM stdin;
895b884f-2a87-4d15-b10c-e347e28ca587	1eb8e1aa2e9e8fd5189af907d8866281ce365bac010f570b7aa6f06a43b6a7db	2026-06-13 18:37:47.595524+00	20260613175324_add_user_and_relations	\N	\N	2026-06-13 18:37:47.253432+00	1
2189ac7b-fc06-4bd6-a10c-7cb9b923a661	02ce287074113ea227f1b891dfb1e114eb60d1204338b75fa881b795be677db3	2026-06-22 10:42:17.340788+00	20260621140000_pt_br_domain_rename	\N	\N	2026-06-22 10:42:16.960064+00	1
eeb9fae7-8987-4827-a20b-a34c340d0fa1	7b226ce922f85cdf2000666927cb039d1d226708d0358cf4316db3ee88bfbcad	2026-06-13 18:37:47.848485+00	20260613181611_configure_better_auth_schema	\N	\N	2026-06-13 18:37:47.600885+00	1
c6ed9399-9e23-49f1-a632-b20752aa3a54	7e09b8780f19c2c88632e8a15daf36cbeec5861cd0c01f3d8114faed7873f0be	2026-06-13 18:38:32.118729+00	20260613183831_make_user_id_mandatory	\N	\N	2026-06-13 18:38:31.938365+00	1
a1a49f6d-155e-4557-b8da-b9428cadcd92	cdf074b34025923226f54ee44c661c6830a001617136d6a6b150988e74906f11	2026-06-20 15:24:26.384798+00	20260620120000_add_installment_payment_method	\N	\N	2026-06-20 15:24:26.27683+00	1
bd7da326-af99-47f2-90da-fb8638b0fbe9	9180cab2d155bdf8c6ba86d59802a3ffd30491c36667502039b81845b7b34479	2026-06-22 10:42:17.428366+00	20260621150000_debt_period_payments	\N	\N	2026-06-22 10:42:17.34919+00	1
1ffc4dd2-3598-45da-8e72-6f17eb8a23c4	540d45e48d0476bcd1b6df0d81d504ab024d34469050d43d728b38a78025730e	2026-06-20 17:23:53.191699+00	20260620140000_financial_flow	\N	\N	2026-06-20 17:23:53.143292+00	1
c919ab67-8540-493f-8044-e2cbb650bd29	e81500324f165d5ca25a8729ef691f6055fada7fcfd21e8c38e697c3dcaa68de	2026-06-20 18:17:24.27185+00	20260620160000_add_income_notes	\N	\N	2026-06-20 18:17:24.241306+00	1
0c3c2644-bb3b-497c-8101-b9da4643de92	fb71dea536ce81f46840f450b4a4cf04c614e3f2595e5d4be67b6a059b383e59	\N	20260620180000_add_installment_payment	A migration failed to apply. New migrations cannot be applied before the error is recovered from. Read more about how to resolve migration issues in a production database: https://pris.ly/d/migrate-resolve\n\nMigration name: 20260620180000_add_installment_payment\n\nDatabase error code: 42P07\n\nDatabase error:\nERROR: relation "InstallmentPayment" already exists\n\nDbError { severity: "ERROR", parsed_severity: Some(Error), code: SqlState(E42P07), message: "relation \\"InstallmentPayment\\" already exists", detail: None, hint: None, position: None, where_: None, schema: None, table: None, column: None, datatype: None, constraint: None, file: Some("heap.c"), line: Some(1150), routine: Some("heap_create_with_catalog") }\n\n   0: sql_schema_connector::apply_migration::apply_script\n           with migration_name="20260620180000_add_installment_payment"\n             at schema-engine/connectors/sql-schema-connector/src/apply_migration.rs:113\n   1: schema_commands::commands::apply_migrations::Applying migration\n           with migration_name="20260620180000_add_installment_payment"\n             at schema-engine/commands/src/commands/apply_migrations.rs:95\n   2: schema_core::state::ApplyMigrations\n             at schema-engine/core/src/state.rs:260	2026-06-22 10:42:14.605901+00	2026-06-22 10:40:03.664293+00	0
9b85b20f-b343-4ffa-b0e8-32e86e32b71b	fb71dea536ce81f46840f450b4a4cf04c614e3f2595e5d4be67b6a059b383e59	2026-06-22 10:42:14.623497+00	20260620180000_add_installment_payment		\N	2026-06-22 10:42:14.623497+00	0
6cb8a080-b089-4f20-88cf-daf61a0c195d	8dc81540eccb8dffda6e49864a70a527603b50fb9b29b1dbad28b39238fa9aae	2026-06-22 10:42:17.616854+00	20260621160000_money_decimal	\N	\N	2026-06-22 10:42:17.434609+00	1
33675f1f-ca49-4f76-927a-78b4d23ebbc4	099015e0214a238d7263e4d98c999f7a095584e9ea5dfa39ea8293e9514f8abc	2026-06-22 10:42:16.950237+00	20260621120000_category_parcela_indexes	\N	\N	2026-06-22 10:42:16.758604+00	1
\.


--
-- Data for Name: account; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.account (id, "accountId", "providerId", "userId", "accessToken", "refreshToken", "idToken", "accessTokenExpiresAt", "refreshTokenExpiresAt", scope, password, "createdAt", "updatedAt") FROM stdin;
Qddm9apgHS8D9Cz07OCExlv9RsbPIYdy	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	credential	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	\N	\N	\N	\N	\N	\N	4a79d533d99f2e243ae10356a7e2c845:b08b7e15b0cea982631b69a5300fedec808d9717fbab8b3c730909eca3306e6b7a86263351e77adeedea58fec8c49c9204a47603bf64ce659373c710bdb29a77	2026-06-13 20:57:40.572	2026-06-13 23:52:25.546
qDM0mWPmyzGAn009oDjStJzJgPHhY7U6	cPb393QxJPWXEolplk764qQhiODk2SeL	credential	cPb393QxJPWXEolplk764qQhiODk2SeL	\N	\N	\N	\N	\N	\N	041838fd03f4d1e31b8f8a5a45395a29:cdfeb64e8ed89fd97abd1e88439749ba4d099c354bbeafb3757058c0ae618faef8bb0a26e3602bbda1ae90dd020e10aa32055e7d15a64bbf567cb1c9781b334e	2026-06-20 13:44:20.297	2026-06-20 13:44:20.297
\.


--
-- Data for Name: cartao; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.cartao (id, nome, limite, dia_fechamento, dia_vencimento, cor, usuario_id, criado_em, atualizado_em) FROM stdin;
93dd1ec0-3c05-4560-a5e7-08f1575b446f	Picpay	2240	9	15	#10b981	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-09 13:40:35.697	2026-06-09 13:40:35.697
8bd8c67f-364b-421e-a968-e931d4e2dddc	Nubank	300	10	17	#6366f1	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-08 22:07:01.049	2026-06-09 13:41:10.083
d9c96b0f-1e7f-4f4b-948a-269ecbec4187	Bradesco	2630	8	15	#ef4444	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 11:29:12.738	2026-06-12 11:29:12.738
e3d4d932-6a75-4fd1-9476-222eb5d88f5f	Mercado Pago	1900	11	16	#3b82f6	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 11:34:26.791	2026-06-15 12:08:55.383
\.


--
-- Data for Name: categoria; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.categoria (id, nome, cor, icone, percentual_alocacao, limite_maximo, usuario_id, criado_em, atualizado_em) FROM stdin;
cbe23cd8-3771-453f-b8e8-6877c4f17527	Qualidade de vida	#10b981	Plane	15	\N	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-08 21:50:42.676	2026-06-08 21:51:41.164
eead63a0-17c0-40ee-b3e2-bf1957a92ea8	Investimentos	#6366f1	PiggyBank	25	\N	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-08 21:51:27.979	2026-06-08 21:51:51.336
a722cb8d-ac13-41fa-b4e4-438d97aef91d	Essenciais	#8b5cf6	CircleDollarSign	\N	\N	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-08 21:49:40.008	2026-06-08 21:52:18.335
37b9b4ca-f04a-4200-a299-4598dd96e8f6	Conhecimento	#ec4899	GraduationCap	5	\N	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-08 21:52:47.572	2026-06-08 21:54:15.809
180b5c58-43ed-495a-8dce-ec7135717675	Mimos	#ec4899	ShoppingCart	\N	\N	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-08 22:03:43.127	2026-06-08 22:03:43.127
e1e3c434-c51f-46f1-96c1-9ca81030d461	Outrem	#f97316	Gift	\N	\N	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 13:04:20.97	2026-06-12 13:04:20.97
5924d7dc-9037-403a-9b52-7b6ccbedb15d	Non mea	#f59e0b	Zap	\N	\N	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 13:11:48.234	2026-06-12 13:11:48.234
5fbcb172-7597-414b-a21a-1e176afc087c	Imprevistos	#ef4444	HeartPulse	\N	\N	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 13:18:26.25	2026-06-12 13:18:26.25
5ab13b58-20eb-402b-8c55-bfecb2a6d986	Setup	#ec4899	Smartphone	\N	\N	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-20 15:55:46.268	2026-06-20 15:55:46.268
\.


--
-- Data for Name: compra_parcelada; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.compra_parcelada (id, descricao, valor_total, quantidade_parcelas, parcela_inicial, valor_parcela, data_inicio, cartao_id, categoria_id, usuario_id, criado_em, atualizado_em, forma_pagamento, descricao_forma_pagamento) FROM stdin;
fdae7bcb-b5d3-43f8-9b0b-bd929160a411	Iphone 13	1589.60	10	5	158.96	2026-01-28 00:00:00	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	180b5c58-43ed-495a-8dce-ec7135717675	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 12:31:59.797	2026-06-12 12:31:59.797	CARTAO	\N
46702216-2837-4398-8c05-c6617499b575	Roupas TCC	300.00	6	3	50.00	2026-03-16 00:00:00	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	180b5c58-43ed-495a-8dce-ec7135717675	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 12:33:59.879	2026-06-12 12:33:59.879	CARTAO	\N
0cc1cfaa-5c25-4031-b840-4af9c5f15bf7	Aliança	80.00	2	2	40.00	2026-04-18 00:00:00	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	180b5c58-43ed-495a-8dce-ec7135717675	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 12:42:12.969	2026-06-12 12:42:12.969	CARTAO	\N
085be4d4-b60e-4774-854a-fb04fa335ca1	Óculos	1240.00	10	4	124.00	2026-02-26 00:00:00	93dd1ec0-3c05-4560-a5e7-08f1575b446f	cbe23cd8-3771-453f-b8e8-6877c4f17527	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 13:02:28.17	2026-06-12 13:02:28.17	CARTAO	\N
4ddddb35-3015-46fa-8757-f205e5a17aad	Mouse	449.84	8	7	56.23	2025-11-12 00:00:00	93dd1ec0-3c05-4560-a5e7-08f1575b446f	180b5c58-43ed-495a-8dce-ec7135717675	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 13:06:52.299	2026-06-12 13:06:52.299	CARTAO	\N
402b3d7a-83d4-423b-95ab-bcf51b948850	Gastos apartamento antigo	264.97	1	1	264.97	2026-06-06 00:00:00	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	5fbcb172-7597-414b-a21a-1e176afc087c	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 13:19:48.081	2026-06-20 15:58:41.298	CARTAO	Gastos com pintura/reforma do antigo apartamento em Várzea Alegre
ad8c99cf-347f-4ec6-8af5-fd7920a066bc	Roupeiro	107.90	12	1	8.99	2026-02-15 00:00:00	\N	cbe23cd8-3771-453f-b8e8-6877c4f17527	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-20 15:53:50.758	2026-06-21 02:11:32.38	DINHEIRO	Pagamento em boleto na Masterlar Várzea Alegre
798172f1-d791-455c-bcdc-324ddc08919a	Placa mãe	417.84	4	3	104.46	2026-03-09 00:00:00	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	180b5c58-43ed-495a-8dce-ec7135717675	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-21 03:17:11.369	2026-06-21 03:20:14.849	CARTAO	\N
bfd7eec0-a05a-4558-9190-3a85a231bc06	Monitor LG Ultragear 34pol	1619.60	10	1	161.96	2026-06-04 00:00:00	93dd1ec0-3c05-4560-a5e7-08f1575b446f	180b5c58-43ed-495a-8dce-ec7135717675	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 12:59:55.585	2026-06-20 16:00:09.797	CARTAO	\N
2402f6cd-6b3e-4be7-a586-3b220090f3f4	Janela de vidro	204.00	3	3	68.00	2026-03-16 00:00:00	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	cbe23cd8-3771-453f-b8e8-6877c4f17527	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 12:35:17.251	2026-06-20 16:02:03.092	CARTAO	Janela comprada para a casa de pai
147ea5a0-28e4-46ab-8591-594ed8ba4518	Microfone Fifine AM8	426.48	8	5	53.31	2026-01-11 00:00:00	93dd1ec0-3c05-4560-a5e7-08f1575b446f	e1e3c434-c51f-46f1-96c1-9ca81030d461	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 13:05:11.143	2026-06-20 15:56:38.231	CARTAO	Presente Duda (Aniversário de namoro 2 anos)
c665c009-c5ec-44ac-a39c-e88322efdaa0	Monitor AOC 27pol 	629.00	10	3	62.90	2026-03-14 00:00:00	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	e1e3c434-c51f-46f1-96c1-9ca81030d461	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 13:11:00.088	2026-06-20 15:58:18.277	CARTAO	Monitor de Eduarda que ela paga no meu cartão.
261f209d-98b2-44db-9479-2128d0a39918	Pix crédito	565.90	2	2	282.95	2026-04-05 00:00:00	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	eead63a0-17c0-40ee-b3e2-bf1957a92ea8	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 13:18:05.106	2026-06-20 16:02:46.5	CARTAO	Valor dos pagamentos remancecentes do antigo apartamento
c4898061-4556-49fc-bc65-3eb3da62f231	Maquininha de barba	120.00	2	1	60.00	2026-06-06 00:00:00	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	180b5c58-43ed-495a-8dce-ec7135717675	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 13:20:08.186	2026-06-20 16:41:48.153	CARTAO	\N
5bb15042-4a75-482c-827c-dd0925a7adc1	Sapatênis	170.15	5	1	34.03	2026-06-09 00:00:00	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	180b5c58-43ed-495a-8dce-ec7135717675	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 12:53:03.909	2026-06-20 16:00:37.107	CARTAO	Comprado para minha formatura
a58441eb-de6b-4985-a310-bf95eceb4827	Roupas	160.00	2	1	80.00	2026-05-09 00:00:00	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	180b5c58-43ed-495a-8dce-ec7135717675	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 12:33:25.857	2026-06-20 16:01:06.216	CARTAO	Comprado para minha formatura
a93eba6f-5c38-4a4d-8b66-ca01d61f931c	Kits Flora Pura	124.30	2	2	62.15	2026-04-18 00:00:00	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	e1e3c434-c51f-46f1-96c1-9ca81030d461	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 12:36:26.754	2026-06-20 16:01:37.507	CARTAO	Lembrancinha de aniversário dos meus sogros
b3233fdc-92b0-43e8-8476-8343b6202825	RTX 5060 TI	2100.00	7	1	300.00	2026-06-12 00:00:00	\N	5ab13b58-20eb-402b-8c55-bfecb2a6d986	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-20 17:53:05.637	2026-06-20 17:53:05.637	DINHEIRO	Pago mensalmente a pai
bc48693e-adee-4efa-aee7-73e809138836	Iphone 13 Pro	648.30	5	1	129.66	2026-05-15 00:00:00	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	180b5c58-43ed-495a-8dce-ec7135717675	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 12:30:09.399	2026-06-21 02:06:33.647	CARTAO	Dei o Iphone 13 de entrada e parcelei o restante desse 13 Pro
89f7c3ab-2bcc-4f8f-ae4c-acbbc9bf56b1	Teclado Logitech Master Keys	500.22	9	1	55.58	2025-11-12 00:00:00	\N	180b5c58-43ed-495a-8dce-ec7135717675	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-20 17:43:32.181	2026-06-21 02:11:53.703	DINHEIRO	Pago a pai mensalmente
d29d85e1-59f9-4016-bb1d-8749a8de6653	Viagem São Paulo (Parte 2)	360.34	1	1	360.34	2026-06-18 00:00:00	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	cbe23cd8-3771-453f-b8e8-6877c4f17527	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-21 03:09:53.775	2026-06-21 03:09:53.775	CARTAO	\N
6f4690a4-9840-40ee-9e7a-069f825db96d	Viagem São Paulo (Parte 1)	750.00	4	1	187.50	2026-06-18 00:00:00	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	cbe23cd8-3771-453f-b8e8-6877c4f17527	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-21 03:05:21.812	2026-06-21 03:11:23.385	CARTAO	\N
80b08668-1d69-450d-822b-aeb1d1e6344e	Viagem São Paulo (Parte 3)	159.70	6	1	26.62	2026-06-18 00:00:00	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	cbe23cd8-3771-453f-b8e8-6877c4f17527	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-21 03:10:55.007	2026-06-21 03:13:49.96	CARTAO	\N
f8944d77-df87-4a33-8135-9532d0c0d046	Kit de pintura a óleo (parte 1)	188.52	4	1	47.13	2026-05-14 00:00:00	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	e1e3c434-c51f-46f1-96c1-9ca81030d461	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 13:21:38.947	2026-06-21 03:15:52.918	CARTAO	Presente de aniversário de Eduarda
8e427b78-a731-496c-a296-d1c18018b7c0	Kit de pintura a óleo (parte 2)	278.88	8	1	34.86	2026-05-14 00:00:00	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	e1e3c434-c51f-46f1-96c1-9ca81030d461	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 13:22:21.076	2026-06-21 03:16:04.469	CARTAO	Presente de aniversário de Eduarda
\.


--
-- Data for Name: despesa_fixa; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.despesa_fixa (id, descricao, valor, margem_variacao, dia_vencimento, tipo_recorrencia, dia_recorrencia, mes_recorrencia, categoria_id, data_inicio, data_fim, ativo, usuario_id, criado_em, atualizado_em, reserva_emergencia) FROM stdin;
8238a6a9-dafe-485c-ae1f-4fb4830dc982	Internet	62.45	0	27	MENSAL	27	\N	a722cb8d-ac13-41fa-b4e4-438d97aef91d	2026-06-27 15:00:00	\N	t	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-09 13:11:29.072	2026-06-09 13:11:29.072	f
174792eb-02eb-4c7a-b513-c87055fccccf	DAS MEI	85	5	20	MENSAL	20	\N	a722cb8d-ac13-41fa-b4e4-438d97aef91d	2026-06-20 15:00:00	\N	t	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-09 13:21:33.244	2026-06-09 13:21:33.244	f
a7dfbe40-bae9-4220-986b-ae409410401e	Barbeiro	40	15	15	QUINZENAL	15	\N	cbe23cd8-3771-453f-b8e8-6877c4f17527	2026-06-15 15:00:00	\N	t	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-09 20:49:31.598	2026-06-09 20:49:31.598	f
987751e1-d941-4b80-b593-f5db4e3deca6	Youtube	11	0	12	MENSAL	12	\N	180b5c58-43ed-495a-8dce-ec7135717675	2026-06-19 00:00:00	\N	t	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-19 17:29:58.563	2026-06-19 17:30:26.948	f
b9fb33d5-e1dc-4b2d-9c82-7857aaa70001	Energia	200	20	5	MENSAL	5	\N	a722cb8d-ac13-41fa-b4e4-438d97aef91d	2026-06-05 00:00:00	\N	t	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-11 14:15:48.128	2026-06-20 13:18:46.285	f
54935fd6-dac5-4479-8105-a52c23d1b4a4	Mercado	400	20	15	QUINZENAL	15	\N	a722cb8d-ac13-41fa-b4e4-438d97aef91d	2026-06-15 00:00:00	\N	t	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-09 20:45:02.279	2026-06-20 15:15:31.232	f
5fc706e3-bbc0-4bc2-879c-aa88132a190b	Spotify	7	0	20	MENSAL	20	\N	180b5c58-43ed-495a-8dce-ec7135717675	2026-06-20 15:00:00	\N	t	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-20 15:15:57.252	2026-06-20 15:15:57.252	f
7c336387-e0de-454e-89e6-a7f3c85a2567	Reserva de emergência	1500	0	12	MENSAL	12	\N	eead63a0-17c0-40ee-b3e2-bf1957a92ea8	2026-06-12 15:00:00	\N	t	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-20 16:33:27.951	2026-06-20 16:33:27.951	f
\.


--
-- Data for Name: divida; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.divida (id, descricao, valor, recorrente, data, dia_vencimento, categoria_id, data_fim, pago, usuario_id, criado_em, atualizado_em) FROM stdin;
\.


--
-- Data for Name: entrada; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.entrada (id, descricao, valor, recorrente, tipo_recorrencia, dia_recorrencia, mes_recorrencia, data, data_fim, quantidade_recorrencias, usuario_id, criado_em, atualizado_em, observacoes) FROM stdin;
483a83bd-5447-43c2-b6ea-15e6ddd53b4a	Salário	5500.00	t	MENSAL	12	\N	2026-06-12 15:00:00	\N	\N	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-20 18:21:43.303	2026-06-20 18:21:43.303	Prestação de serviço na G4Flex
6e8db771-dd58-4f83-86ad-758b2925fcbe	Projeto Cantina Kariri	600.00	t	MENSAL	22	\N	2026-06-22 15:00:00	2026-07-22 15:00:00	2	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-08 20:47:29.988	2026-06-20 18:23:47.791	Venda da identidade visual da Cantina Kariri
a99eab01-a21a-42f6-b6a0-ff000b1b1aec	Monitor Leo	600.00	f	NENHUMA	\N	\N	2026-07-30 00:00:00	\N	\N	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-09 12:56:24.053	2026-06-20 18:27:21.278	Venda do monitor a Leonardo
87451d72-001e-40eb-a9c3-97275eb6ad78	Monitor Eduarda	62.90	t	MENSAL	5	\N	2026-04-05 15:00:00	2027-01-05 15:00:00	10	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 15:08:24.314	2026-06-22 00:31:29.535	Compra que Eduarda fez no meu cartão e me paga mensalmente.
\.


--
-- Data for Name: fatura_cartao; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.fatura_cartao (id, cartao_id, usuario_id, mes, ano, valor_real, status, criado_em, atualizado_em, valor_esperado, valor_real_manual, valor_esperado_atualizado_em) FROM stdin;
8dca8e55-b030-4f5f-a42d-d29c744d62e9	8bd8c67f-364b-421e-a968-e931d4e2dddc	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	8	2026	0	ABERTA	2026-06-20 17:37:17.522	2026-06-21 03:18:04.592	0	f	2026-06-21 03:18:04.591
e799ba63-d29b-4bd5-a7ae-4f1468157775	8bd8c67f-364b-421e-a968-e931d4e2dddc	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	9	2026	0	ABERTA	2026-06-20 17:37:17.53	2026-06-21 03:18:04.604	0	f	2026-06-21 03:18:04.603
91d6accb-7e35-4f5c-9fd4-4425e05d1b6b	8bd8c67f-364b-421e-a968-e931d4e2dddc	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	10	2026	0	ABERTA	2026-06-20 17:37:17.538	2026-06-21 03:18:04.614	0	f	2026-06-21 03:18:04.613
ef8914a6-4ef5-42f1-b262-67bc8df982e3	8bd8c67f-364b-421e-a968-e931d4e2dddc	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	11	2026	0	ABERTA	2026-06-20 17:37:17.545	2026-06-21 03:18:04.625	0	f	2026-06-21 03:18:04.625
bbf6325d-eee8-4b19-954a-9c6ba1692595	8bd8c67f-364b-421e-a968-e931d4e2dddc	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	12	2026	0	ABERTA	2026-06-20 17:37:17.553	2026-06-21 03:18:04.637	0	f	2026-06-21 03:18:04.636
12c5ed13-1503-41d6-822f-b1bbce3d1440	8bd8c67f-364b-421e-a968-e931d4e2dddc	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	1	2027	0	ABERTA	2026-06-20 17:37:17.56	2026-06-21 03:18:04.647	0	f	2026-06-21 03:18:04.646
a68d0245-ab9c-4e8a-8dfb-ab0187e83a11	8bd8c67f-364b-421e-a968-e931d4e2dddc	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2	2027	0	ABERTA	2026-06-20 17:37:17.57	2026-06-21 03:18:04.659	0	f	2026-06-21 03:18:04.658
34feaca3-1888-41ea-ab37-d96b66a2fa41	8bd8c67f-364b-421e-a968-e931d4e2dddc	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	3	2027	0	ABERTA	2026-06-20 17:37:17.577	2026-06-21 03:18:04.672	0	f	2026-06-21 03:18:04.671
3bc0087c-5742-4097-919f-05e03dc50983	8bd8c67f-364b-421e-a968-e931d4e2dddc	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	6	2025	0	PAGA	2026-06-20 17:37:17.401	2026-06-21 03:18:04.44	0	f	2026-06-21 03:18:04.44
9af7a6df-8786-4244-bd60-2d96362c1be1	8bd8c67f-364b-421e-a968-e931d4e2dddc	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	4	2027	0	ABERTA	2026-06-20 17:37:17.585	2026-06-21 03:18:04.679	0	f	2026-06-21 03:18:04.679
84df37d4-196e-497e-9ffa-cf36c71e3401	8bd8c67f-364b-421e-a968-e931d4e2dddc	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	5	2027	0	ABERTA	2026-06-20 17:37:17.593	2026-06-21 03:18:04.687	0	f	2026-06-21 03:18:04.686
e8fa6ab5-8880-47b7-8e1b-d3520e9948ec	8bd8c67f-364b-421e-a968-e931d4e2dddc	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	6	2027	0	ABERTA	2026-06-20 17:37:17.6	2026-06-21 03:18:04.694	0	f	2026-06-21 03:18:04.693
77d7231b-9818-4613-9b65-fe84e500205e	8bd8c67f-364b-421e-a968-e931d4e2dddc	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	5	2026	0	PAGA	2026-06-20 17:37:17.5	2026-06-21 03:18:04.559	0	f	2026-06-21 03:18:04.558
39ce3e19-6f24-4468-9825-33b10eb998b8	8bd8c67f-364b-421e-a968-e931d4e2dddc	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	6	2026	0	PAGA	2026-06-12 11:28:13.368	2026-06-21 03:18:04.569	0	f	2026-06-21 03:18:04.569
f99a7744-6f73-409b-8699-1660e032799e	8bd8c67f-364b-421e-a968-e931d4e2dddc	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	7	2026	0	ABERTA	2026-06-20 17:37:17.515	2026-06-21 03:18:04.581	0	f	2026-06-21 03:18:04.58
b2611a22-b249-4b33-9275-f30a68a9452e	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	1	2027	0	ABERTA	2026-06-20 17:38:13.791	2026-06-21 03:18:04.853	0	f	2026-06-21 03:18:04.853
769093c8-0f17-4ee5-9724-40042fa2059a	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2	2027	0	ABERTA	2026-06-20 17:38:13.799	2026-06-21 03:18:04.862	0	f	2026-06-21 03:18:04.861
09fdd166-bd3a-47de-aff3-c927eb3cbf6f	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	3	2027	0	ABERTA	2026-06-20 17:38:13.806	2026-06-21 03:18:04.869	0	f	2026-06-21 03:18:04.868
c5c9c089-f613-4267-aa51-97527ce2b0e3	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	4	2027	0	ABERTA	2026-06-20 17:38:13.814	2026-06-21 03:18:04.877	0	f	2026-06-21 03:18:04.876
bf075a00-58a9-4323-b00c-2145f6d34372	93dd1ec0-3c05-4560-a5e7-08f1575b446f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	4	2027	0	ABERTA	2026-06-20 17:38:13.425	2026-06-21 03:18:04.42	0	f	2026-06-21 03:18:04.419
3649222f-cc88-49f1-a583-5f0022277348	93dd1ec0-3c05-4560-a5e7-08f1575b446f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	5	2027	0	ABERTA	2026-06-20 17:38:13.433	2026-06-21 03:18:04.426	0	f	2026-06-21 03:18:04.426
64c976ba-a1f1-49d9-95a9-1fd6c9ceba44	93dd1ec0-3c05-4560-a5e7-08f1575b446f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	6	2027	0	ABERTA	2026-06-20 17:38:13.441	2026-06-21 03:18:04.434	0	f	2026-06-21 03:18:04.433
32b1ee7b-5dcb-4b2e-b9d0-4adbd635bb6e	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	5	2027	0	ABERTA	2026-06-20 17:38:13.821	2026-06-21 03:18:04.885	0	f	2026-06-21 03:18:04.884
53f0d598-6d64-4f40-b0d5-b70e0a6c82e3	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	6	2027	0	ABERTA	2026-06-20 17:38:13.829	2026-06-21 03:18:04.892	0	f	2026-06-21 03:18:04.891
367fd4c8-01b8-4da7-9d90-9346c8e6a031	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	9	2026	351.19	ABERTA	2026-06-20 17:38:13.76	2026-06-22 10:42:25.822	351.19	f	2026-06-22 10:42:25.821
02b61924-c1c8-4dc8-a7ff-1e8494be0694	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	10	2026	351.19	ABERTA	2026-06-20 17:38:13.768	2026-06-22 10:42:25.829	351.19	f	2026-06-22 10:42:25.828
996f468b-b07f-434c-9f5d-372e36305e7a	93dd1ec0-3c05-4560-a5e7-08f1575b446f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	7	2026	285.96	ABERTA	2026-06-20 17:38:13.353	2026-06-22 10:42:24.691	285.96	f	2026-06-22 10:42:24.69
d84f1c82-2ff0-44f6-97b9-ce176a9b3136	93dd1ec0-3c05-4560-a5e7-08f1575b446f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	8	2026	285.96	ABERTA	2026-06-20 17:38:13.361	2026-06-22 10:42:24.698	285.96	f	2026-06-22 10:42:24.697
b235f387-3e08-47bb-80d4-fed713b8e1e9	93dd1ec0-3c05-4560-a5e7-08f1575b446f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	9	2026	285.96	ABERTA	2026-06-20 17:38:13.369	2026-06-22 10:42:24.704	285.96	f	2026-06-22 10:42:24.704
2e0c54f2-f9d8-4d08-8a73-d6bf8fa2c943	93dd1ec0-3c05-4560-a5e7-08f1575b446f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	10	2026	161.96	ABERTA	2026-06-20 17:38:13.377	2026-06-22 10:42:24.711	161.96	f	2026-06-22 10:42:24.71
639b6f97-db4b-4638-a4bb-8461d1e07cd5	93dd1ec0-3c05-4560-a5e7-08f1575b446f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	6	2025	0	PAGA	2026-06-20 17:38:13.208	2026-06-22 10:42:24.354	0	f	2026-06-22 10:42:24.353
098b0f6c-9c69-4a02-9b22-e19ffcaec3ed	93dd1ec0-3c05-4560-a5e7-08f1575b446f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	7	2025	0	PAGA	2026-06-20 17:38:13.243	2026-06-22 10:42:24.362	0	f	2026-06-22 10:42:24.361
b813d810-85a1-417e-b7d5-92aeb65d0525	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	6	2026	469.86	PAGA	2026-06-12 11:34:42.329	2026-06-22 10:42:26.087	469.86	f	2026-06-22 10:42:26.086
7f600093-d24d-47cf-b864-abf89663b1d7	93dd1ec0-3c05-4560-a5e7-08f1575b446f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	6	2026	285.96	PAGA	2026-06-12 11:27:49.402	2026-06-22 10:42:24.685	285.96	f	2026-06-22 10:42:24.684
d32a9c8c-9631-441f-b8a5-6b412fea48d0	93dd1ec0-3c05-4560-a5e7-08f1575b446f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	3	2027	161.96	ABERTA	2026-06-20 17:38:13.417	2026-06-22 10:42:24.743	161.96	f	2026-06-22 10:42:24.742
87b58304-6441-4ba2-bd86-2c621fefd2f8	93dd1ec0-3c05-4560-a5e7-08f1575b446f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	5	2026	177.31	PAGA	2026-06-20 17:38:13.337	2026-06-22 10:42:24.98	177.31	f	2026-06-22 10:42:24.98
014d09c2-1294-4b58-a1c4-cf0790617faf	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	7	2026	560.15	ABERTA	2026-06-20 17:38:13.744	2026-06-22 10:42:25.808	560.15	f	2026-06-22 10:42:25.807
6c270f40-0004-418b-af58-f0d13da3ebfa	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	8	2026	351.19	ABERTA	2026-06-20 17:38:13.752	2026-06-22 10:42:25.815	351.19	f	2026-06-22 10:42:25.814
410389ee-8808-4a88-8571-29cd7bb87319	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	11	2026	0	ABERTA	2026-06-20 17:38:13.776	2026-06-21 03:18:04.838	0	f	2026-06-21 03:18:04.837
41d8a38b-e259-4c39-9ee0-b35f0706c346	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	12	2026	0	ABERTA	2026-06-20 17:38:13.783	2026-06-21 03:18:04.845	0	f	2026-06-21 03:18:04.845
be0d8762-0258-48f7-af2e-2acc00e36d61	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	6	2025	0	PAGA	2026-06-20 17:38:13.837	2026-06-21 03:20:14.902	0	f	2026-06-21 03:20:14.901
deaeb97a-b0c7-43f0-9897-8edb2c40c605	8bd8c67f-364b-421e-a968-e931d4e2dddc	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	8	2025	0	PAGA	2026-06-20 17:37:17.426	2026-06-21 03:18:04.455	0	f	2026-06-21 03:18:04.454
16cf5948-e8c1-4955-bb2b-7d321b470fed	8bd8c67f-364b-421e-a968-e931d4e2dddc	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	9	2025	0	PAGA	2026-06-20 17:37:17.435	2026-06-21 03:18:04.465	0	f	2026-06-21 03:18:04.464
1362dcba-09b9-421d-a89d-1bfdb337f701	8bd8c67f-364b-421e-a968-e931d4e2dddc	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	10	2025	0	PAGA	2026-06-20 17:37:17.444	2026-06-21 03:18:04.477	0	f	2026-06-21 03:18:04.476
6b6beb8e-7fc4-49f9-a7c8-da1ffc259f1c	8bd8c67f-364b-421e-a968-e931d4e2dddc	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	11	2025	0	PAGA	2026-06-20 17:37:17.454	2026-06-21 03:18:04.489	0	f	2026-06-21 03:18:04.488
64b855f5-e0ba-4e25-9f1d-e02a2c5b5c1c	8bd8c67f-364b-421e-a968-e931d4e2dddc	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	12	2025	0	PAGA	2026-06-20 17:37:17.463	2026-06-21 03:18:04.501	0	f	2026-06-21 03:18:04.5
13b1fa7f-fc16-44a0-8a19-e5c34a8f983c	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	6	2027	0	ABERTA	2026-06-20 17:38:14.028	2026-06-21 03:20:15.138	0	f	2026-06-21 03:20:15.137
c6164bf6-5c8a-4191-a0d0-2cefe6556830	8bd8c67f-364b-421e-a968-e931d4e2dddc	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	1	2026	0	PAGA	2026-06-20 17:37:17.471	2026-06-21 03:18:04.513	0	f	2026-06-21 03:18:04.512
694c4baf-9f34-404b-82cc-44186ff5330b	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2	2027	0	ABERTA	2026-06-20 17:38:13.994	2026-06-21 03:20:15.105	0	f	2026-06-21 03:20:15.104
a354513b-d6c8-4d17-93d9-1b8e28a0e535	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	3	2027	0	ABERTA	2026-06-20 17:38:14.003	2026-06-21 03:20:15.113	0	f	2026-06-21 03:20:15.112
68ca8bbf-529d-462c-b377-7dc7ed047f39	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	4	2027	0	ABERTA	2026-06-20 17:38:14.011	2026-06-21 03:20:15.121	0	f	2026-06-21 03:20:15.121
e39b91bd-9b7e-4162-9e96-02caf8f8db7c	8bd8c67f-364b-421e-a968-e931d4e2dddc	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2	2026	0	PAGA	2026-06-20 17:37:17.478	2026-06-21 03:18:04.525	0	f	2026-06-21 03:18:04.524
530683b8-9236-41fe-9b49-3336794dcb61	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	5	2027	0	ABERTA	2026-06-20 17:38:14.019	2026-06-21 03:20:15.13	0	f	2026-06-21 03:20:15.129
a540b896-9760-42de-910a-42308442b594	8bd8c67f-364b-421e-a968-e931d4e2dddc	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	7	2025	0	PAGA	2026-06-20 17:37:17.416	2026-06-21 03:18:04.448	0	f	2026-06-21 03:18:04.447
f92e87b9-b4c3-40af-9117-0b94b9d226d2	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	8	2025	0	PAGA	2026-06-20 17:38:13.657	2026-06-21 03:18:04.717	0	f	2026-06-21 03:18:04.716
78ab444c-bcee-4a30-9ec0-6fcdda6e1581	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	9	2025	0	PAGA	2026-06-20 17:38:13.665	2026-06-21 03:18:04.724	0	f	2026-06-21 03:18:04.724
d7332d67-f9eb-4d07-ac69-bde291ab1794	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	11	2025	0	PAGA	2026-06-20 17:38:13.681	2026-06-22 10:42:23.722	0	f	2026-06-22 10:42:23.721
71ac9128-d26e-4ebc-9334-cd6763670ac6	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	12	2025	0	PAGA	2026-06-20 17:38:13.689	2026-06-22 10:42:23.733	0	f	2026-06-22 10:42:23.732
5def22e3-f06b-4cf6-9014-6dac0f554cfb	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	5	2026	62.9	PAGA	2026-06-20 17:38:13.923	2026-06-22 10:42:25.118	62.9	f	2026-06-22 10:42:25.118
8949c2d9-78c0-4f12-a2fd-18136fa75eab	93dd1ec0-3c05-4560-a5e7-08f1575b446f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	11	2026	161.96	ABERTA	2026-06-20 17:38:13.385	2026-06-22 10:42:24.717	161.96	f	2026-06-22 10:42:24.716
0e1563ea-082a-4770-a56d-f6e97f7abedf	93dd1ec0-3c05-4560-a5e7-08f1575b446f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	8	2025	0	PAGA	2026-06-20 17:38:13.259	2026-06-22 10:42:24.368	0	f	2026-06-22 10:42:24.368
b7d58abf-0251-417f-b9ec-586c4a86bbab	93dd1ec0-3c05-4560-a5e7-08f1575b446f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	9	2025	0	PAGA	2026-06-20 17:38:13.269	2026-06-22 10:42:24.375	0	f	2026-06-22 10:42:24.374
2c23b3b8-3934-4c59-a037-80dce526a92b	93dd1ec0-3c05-4560-a5e7-08f1575b446f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	11	2025	0	PAGA	2026-06-20 17:38:13.287	2026-06-22 10:42:24.94	0	f	2026-06-22 10:42:24.94
ff8408cf-7f9c-4386-bc12-1250d3326d57	93dd1ec0-3c05-4560-a5e7-08f1575b446f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	12	2025	56.23	PAGA	2026-06-20 17:38:13.296	2026-06-22 10:42:24.947	56.23	f	2026-06-22 10:42:24.946
cd4a31d8-7390-406c-9081-caf85758a75a	93dd1ec0-3c05-4560-a5e7-08f1575b446f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	1	2026	56.23	PAGA	2026-06-20 17:38:13.304	2026-06-22 10:42:24.953	56.23	f	2026-06-22 10:42:24.952
d4777f9f-e133-47c3-b08e-cbb3c3b694a5	93dd1ec0-3c05-4560-a5e7-08f1575b446f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	12	2026	161.96	ABERTA	2026-06-20 17:38:13.394	2026-06-22 10:42:24.723	161.96	f	2026-06-22 10:42:24.723
59df62da-f86b-47f1-99f8-4dbd381d9f55	93dd1ec0-3c05-4560-a5e7-08f1575b446f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	1	2027	161.96	ABERTA	2026-06-20 17:38:13.402	2026-06-22 10:42:24.73	161.96	f	2026-06-22 10:42:24.729
26c52ae3-9b89-478e-9d99-ace993c09923	93dd1ec0-3c05-4560-a5e7-08f1575b446f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2	2027	161.96	ABERTA	2026-06-20 17:38:13.41	2026-06-22 10:42:24.737	161.96	f	2026-06-22 10:42:24.736
15d7c2a2-598c-4d88-a7b9-e4880fc1d269	93dd1ec0-3c05-4560-a5e7-08f1575b446f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	10	2025	0	PAGA	2026-06-20 17:38:13.278	2026-06-22 10:42:24.934	0	f	2026-06-22 10:42:24.933
c52b943c-4180-4af1-bc15-2c53561f63aa	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	10	2026	124.38	ABERTA	2026-06-20 17:38:13.963	2026-06-22 10:42:26.114	124.38	f	2026-06-22 10:42:26.113
ff223ae7-d5ce-4a2c-9395-68f67ae7a4b5	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	7	2026	591.85	ABERTA	2026-06-20 17:38:13.938	2026-06-22 10:42:26.093	591.85	f	2026-06-22 10:42:26.092
9714141d-2839-410c-a1c8-54e4606d58c7	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	11	2026	124.38	ABERTA	2026-06-20 17:38:13.971	2026-06-22 10:42:26.12	124.38	f	2026-06-22 10:42:26.12
76c9b607-82bf-45f2-9cf1-49b1f25763cd	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	12	2026	61.48	ABERTA	2026-06-20 17:38:13.979	2026-06-22 10:42:26.127	61.48	f	2026-06-22 10:42:26.126
2e60060e-5fbf-4a9c-b3b8-411e458bd62e	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	1	2027	34.86	ABERTA	2026-06-20 17:38:13.986	2026-06-22 10:42:26.134	34.86	f	2026-06-22 10:42:26.133
85dd5a9b-568d-42d2-8fde-4e73ef42b1e9	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	9	2026	171.51	ABERTA	2026-06-20 17:38:13.955	2026-06-22 10:42:26.107	171.51	f	2026-06-22 10:42:26.106
42b17c54-797d-4c52-8a63-ff01dac516c4	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	8	2026	171.51	ABERTA	2026-06-20 17:38:13.946	2026-06-22 10:42:26.1	171.51	f	2026-06-22 10:42:26.099
ca9d5b88-1633-44d3-abc4-cb4301591010	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	11	2025	0	PAGA	2026-06-20 17:38:13.876	2026-06-21 03:20:14.962	0	f	2026-06-21 03:20:14.962
28d3611e-43cc-4db3-8454-4fa2d6d2e07b	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	12	2025	0	PAGA	2026-06-20 17:38:13.884	2026-06-21 03:20:14.971	0	f	2026-06-21 03:20:14.971
960c9622-7cb1-4982-8c37-106e41be8eb4	8bd8c67f-364b-421e-a968-e931d4e2dddc	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	3	2026	0	PAGA	2026-06-20 17:37:17.485	2026-06-21 03:18:04.536	0	f	2026-06-21 03:18:04.536
90435eec-a4d8-484e-9233-e407090728ab	8bd8c67f-364b-421e-a968-e931d4e2dddc	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	4	2026	0	PAGA	2026-06-20 17:37:17.493	2026-06-21 03:18:04.549	0	f	2026-06-21 03:18:04.548
20a9c469-c5af-4d25-9d36-4ea2c2dee18d	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	6	2025	0	PAGA	2026-06-20 17:38:13.641	2026-06-21 03:18:04.702	0	f	2026-06-21 03:18:04.701
4a5da5ed-0fb2-4c6e-b4ae-5011f270d78a	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	7	2025	0	PAGA	2026-06-20 17:38:13.648	2026-06-21 03:18:04.709	0	f	2026-06-21 03:18:04.709
f6d80fc1-9460-499b-b238-9cd11ab20f33	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	7	2025	0	PAGA	2026-06-20 17:38:13.845	2026-06-21 03:20:14.918	0	f	2026-06-21 03:20:14.917
d15f017d-a6dc-4a63-bc77-5a3c4cf8f863	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	8	2025	0	PAGA	2026-06-20 17:38:13.853	2026-06-21 03:20:14.927	0	f	2026-06-21 03:20:14.926
776367b3-5077-4342-8510-9e835c99ede7	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	9	2025	0	PAGA	2026-06-20 17:38:13.861	2026-06-21 03:20:14.941	0	f	2026-06-21 03:20:14.941
e39a84d8-6749-452c-82d9-8b1c57af023e	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	10	2025	0	PAGA	2026-06-20 17:38:13.868	2026-06-21 03:20:14.952	0	f	2026-06-21 03:20:14.951
73864874-eda6-499a-a28b-9f56cfb78291	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	10	2025	0	PAGA	2026-06-20 17:38:13.674	2026-06-22 10:42:23.703	0	f	2026-06-22 10:42:23.702
a0c2839a-f712-4389-9bf4-744fafa1713e	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	1	2026	0	PAGA	2026-06-20 17:38:13.697	2026-06-22 10:42:23.744	0	f	2026-06-22 10:42:23.744
26a9b5bc-001d-4ca0-8d18-8b189a606cd1	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	1	2026	0	PAGA	2026-06-20 17:38:13.891	2026-06-22 10:42:24.603	0	f	2026-06-22 10:42:24.602
a4ee4bb6-7df4-4c01-b011-ba77eb1ba733	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	3	2026	104.46	PAGA	2026-06-20 17:38:13.907	2026-06-22 10:42:25.309	104.46	f	2026-06-22 10:42:25.308
fa4488a2-5650-45ec-89ea-2ea84814d555	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	4	2026	450.3099999999999	PAGA	2026-06-20 17:38:13.915	2026-06-22 10:42:25.317	450.3099999999999	f	2026-06-22 10:42:25.317
a85139bf-a2a2-4236-840d-edd2b9d0b6c7	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2	2026	158.96	PAGA	2026-06-20 17:38:13.705	2026-06-22 10:42:24.87	158.96	f	2026-06-22 10:42:24.869
90d63862-c650-444f-a5cd-94b7c35a1e9a	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	4	2026	276.96	PAGA	2026-06-20 17:38:13.72	2026-06-22 10:42:25.552	276.96	f	2026-06-22 10:42:25.551
8b998bca-5026-4f55-a098-cc6d8f92d4da	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	3	2026	158.96	PAGA	2026-06-20 17:38:13.713	2026-06-22 10:42:24.876	158.96	f	2026-06-22 10:42:24.876
568bfa2a-3a83-42a9-a647-e73268d8a5b8	93dd1ec0-3c05-4560-a5e7-08f1575b446f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2	2026	53.31	PAGA	2026-06-20 17:38:13.313	2026-06-22 10:42:24.959	53.31	f	2026-06-22 10:42:24.959
c65a5660-d13b-4065-a089-4be12bb0160b	93dd1ec0-3c05-4560-a5e7-08f1575b446f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	3	2026	177.31	PAGA	2026-06-20 17:38:13.321	2026-06-22 10:42:24.966	177.31	f	2026-06-22 10:42:24.965
8d48d87b-b488-423b-a767-84bfe3214c5a	93dd1ec0-3c05-4560-a5e7-08f1575b446f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	4	2026	177.31	PAGA	2026-06-20 17:38:13.329	2026-06-22 10:42:24.974	177.31	f	2026-06-22 10:42:24.973
60b8bcf2-ec94-40d1-bab0-07bbefe29b13	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2	2026	0	PAGA	2026-06-20 17:38:13.899	2026-06-22 10:42:25.096	0	f	2026-06-22 10:42:25.095
d978f359-e2f5-44f1-bb8d-40bbef72c970	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	5	2026	391.11	PAGA	2026-06-20 17:38:13.729	2026-06-22 10:42:25.56	391.11	f	2026-06-22 10:42:25.559
e643046f-9a9c-489a-8cb0-44b7789429df	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	6	2026	452.65	PAGA	2026-06-12 11:29:34.108	2026-06-22 10:42:25.629	452.65	f	2026-06-22 10:42:25.629
\.


--
-- Data for Name: movimentacao; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.movimentacao (id, descricao, valor, data, tipo, categoria_id, cartao_id, compra_parcelada_id, usuario_id, criado_em, atualizado_em) FROM stdin;
ec5af0b6-452a-4e32-a73a-6a79c55cf586	Iphone 13 Pro (Parcela 1/5)	129.66	2026-05-15 00:00:00	SAIDA	180b5c58-43ed-495a-8dce-ec7135717675	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	bc48693e-adee-4efa-aee7-73e809138836	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 12:30:09.426	2026-06-12 12:30:09.426
2272e9a0-f8b4-447e-8c41-266cbe5ca4ac	Iphone 13 (Parcela 5/10)	158.96	2026-01-28 00:00:00	SAIDA	180b5c58-43ed-495a-8dce-ec7135717675	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	fdae7bcb-b5d3-43f8-9b0b-bd929160a411	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 12:31:59.805	2026-06-12 12:31:59.805
9fb2810d-5cfe-4503-818c-49418992ca84	Roupa Formatura (Parcela 1/2)	80.00	2026-05-09 00:00:00	SAIDA	180b5c58-43ed-495a-8dce-ec7135717675	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	a58441eb-de6b-4985-a310-bf95eceb4827	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 12:33:25.867	2026-06-12 12:33:25.867
2183f90e-a8b5-4c14-acf2-2f81aa4595e2	Roupas TCC (Parcela 3/6)	50.00	2026-03-16 00:00:00	SAIDA	180b5c58-43ed-495a-8dce-ec7135717675	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	46702216-2837-4398-8c05-c6617499b575	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 12:33:59.888	2026-06-12 12:33:59.888
68dca96d-1da1-4bbd-98a9-c298e874af2d	Janela de vidro (Parcela 3/3)	68.00	2026-03-16 00:00:00	SAIDA	cbe23cd8-3771-453f-b8e8-6877c4f17527	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	2402f6cd-6b3e-4be7-a586-3b220090f3f4	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 12:35:17.278	2026-06-12 12:35:17.278
fb6d3e2c-2277-4899-b993-66f209b15525	Presente sogros (Parcela 2/2)	62.15	2026-04-18 00:00:00	SAIDA	cbe23cd8-3771-453f-b8e8-6877c4f17527	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	a93eba6f-5c38-4a4d-8b66-ca01d61f931c	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 12:36:26.764	2026-06-12 12:36:26.764
510a2a81-394f-4203-a924-7031ca2edcee	Aliança (Parcela 2/2)	40.00	2026-04-18 00:00:00	SAIDA	180b5c58-43ed-495a-8dce-ec7135717675	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	0cc1cfaa-5c25-4031-b840-4af9c5f15bf7	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 12:42:12.978	2026-06-12 12:42:12.978
93cd36e6-488d-4e25-b92f-20cbb1e97d0c	Sapatênis (Parcela 1/5)	34.03	2026-06-09 00:00:00	SAIDA	180b5c58-43ed-495a-8dce-ec7135717675	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	5bb15042-4a75-482c-827c-dd0925a7adc1	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 12:53:03.92	2026-06-12 12:53:03.92
8b61f432-34c1-46f0-b8a7-356c7a530911	Monitor (Parcela 1/10)	161.96	2026-06-04 00:00:00	SAIDA	180b5c58-43ed-495a-8dce-ec7135717675	93dd1ec0-3c05-4560-a5e7-08f1575b446f	bfd7eec0-a05a-4558-9190-3a85a231bc06	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 12:59:55.612	2026-06-12 12:59:55.612
f4a0779e-a2a5-4181-8e3a-d175b35aedc6	Óculos (Parcela 4/10)	124.00	2026-02-26 00:00:00	SAIDA	cbe23cd8-3771-453f-b8e8-6877c4f17527	93dd1ec0-3c05-4560-a5e7-08f1575b446f	085be4d4-b60e-4774-854a-fb04fa335ca1	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 13:02:28.177	2026-06-12 13:02:28.177
5051972f-08a4-4ad2-b81d-73b52f440dde	Presente Duda (Parcela 5/8)	53.31	2026-01-11 00:00:00	SAIDA	e1e3c434-c51f-46f1-96c1-9ca81030d461	93dd1ec0-3c05-4560-a5e7-08f1575b446f	147ea5a0-28e4-46ab-8591-594ed8ba4518	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 13:05:11.17	2026-06-12 13:05:11.17
35430e86-a666-485f-9906-512c58cadb0c	Mouse (Parcela 7/8)	56.23	2025-11-12 00:00:00	SAIDA	180b5c58-43ed-495a-8dce-ec7135717675	93dd1ec0-3c05-4560-a5e7-08f1575b446f	4ddddb35-3015-46fa-8757-f205e5a17aad	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 13:06:52.307	2026-06-12 13:06:52.307
5718b5a4-6b78-417e-bcb0-57fa8dad01ae	Monitor Eduarda (Parcela 3/10)	62.90	2026-03-14 00:00:00	SAIDA	e1e3c434-c51f-46f1-96c1-9ca81030d461	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	c665c009-c5ec-44ac-a39c-e88322efdaa0	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 13:11:00.117	2026-06-12 13:11:00.117
326c505c-ce3d-4a8c-a631-6596f3ca8c98	Pix crédito (Parcela 2/2)	282.95	2026-04-05 00:00:00	SAIDA	cbe23cd8-3771-453f-b8e8-6877c4f17527	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	261f209d-98b2-44db-9479-2128d0a39918	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 13:18:05.134	2026-06-12 13:18:05.134
70c0fc8e-077d-4f4e-a6a5-a9c5df845c83	Gastos apartamento antigo (Parcela 1/1)	264.97	2026-06-06 00:00:00	SAIDA	5fbcb172-7597-414b-a21a-1e176afc087c	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	402b3d7a-83d4-423b-95ab-bcf51b948850	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 13:19:48.09	2026-06-12 13:19:48.09
af6c4456-4a25-4052-b4b6-d48f8828241b	Maquininha de cabelo (Parcela 1/2)	60.00	2026-06-06 00:00:00	SAIDA	180b5c58-43ed-495a-8dce-ec7135717675	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	c4898061-4556-49fc-bc65-3eb3da62f231	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 13:20:08.192	2026-06-12 13:20:08.192
34b501e7-34c5-48e2-b06f-7565975102f1	Presente Eduarda parte 1 (Parcela 1/4)	47.13	2026-05-14 00:00:00	SAIDA	e1e3c434-c51f-46f1-96c1-9ca81030d461	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	f8944d77-df87-4a33-8135-9532d0c0d046	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 13:21:38.955	2026-06-12 13:21:38.955
53d9c75f-7553-4465-b824-77f7bb8df628	Presente Eduarda parte 2 (Parcela 1/8)	34.86	2026-05-14 00:00:00	SAIDA	e1e3c434-c51f-46f1-96c1-9ca81030d461	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	8e427b78-a731-496c-a296-d1c18018b7c0	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-12 13:22:21.085	2026-06-12 13:22:21.085
b9a7a28f-2a3f-43ff-b28d-1bc08cba3e66	Viagem São Paulo (Parte 2) (Parcela 1/1)	360.34	2026-06-18 00:00:00	SAIDA	cbe23cd8-3771-453f-b8e8-6877c4f17527	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	d29d85e1-59f9-4016-bb1d-8749a8de6653	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-21 03:09:53.827	2026-06-21 03:09:53.827
4260d93f-79b8-4647-8c74-538b59d29549	Roupeiro (Parcela 5/12)	8.99	2026-02-15 00:00:00	SAIDA	cbe23cd8-3771-453f-b8e8-6877c4f17527	\N	ad8c99cf-347f-4ec6-8af5-fd7920a066bc	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-20 15:53:50.783	2026-06-20 15:53:50.783
fc9222a4-3abc-470c-ba52-ddbb3e509f10	Teclado Logitech Master Keys (Parcela 7/9)	55.58	2025-11-12 00:00:00	SAIDA	180b5c58-43ed-495a-8dce-ec7135717675	\N	89f7c3ab-2bcc-4f8f-ae4c-acbbc9bf56b1	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-20 17:43:32.243	2026-06-20 17:43:32.243
e1c1f98e-b308-488b-b23f-8334350cac43	RTX 5060 TI (Parcela 1/7)	300.00	2026-06-12 00:00:00	SAIDA	5ab13b58-20eb-402b-8c55-bfecb2a6d986	\N	b3233fdc-92b0-43e8-8476-8343b6202825	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-20 17:53:05.662	2026-06-20 17:53:05.662
d7d3a7d8-de42-49fb-bdac-324a2a1c6366	Viagem São Paulo (Parte 1) (Parcela 1/4)	187.50	2026-06-20 00:00:00	SAIDA	cbe23cd8-3771-453f-b8e8-6877c4f17527	d9c96b0f-1e7f-4f4b-948a-269ecbec4187	6f4690a4-9840-40ee-9e7a-069f825db96d	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-21 03:05:21.869	2026-06-21 03:05:21.869
7fc8869c-5937-4c41-9314-70c71c1fb21f	Viagem São Paulo (Parte 3) (Parcela 1/6)	26.55	2026-06-18 00:00:00	SAIDA	cbe23cd8-3771-453f-b8e8-6877c4f17527	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	80b08668-1d69-450d-822b-aeb1d1e6344e	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-21 03:10:55.049	2026-06-21 03:10:55.049
73f2613a-168d-471b-9ba4-8cd962bb8529	Placa mãe (Parcela 4/4)	104.46	2026-03-09 00:00:00	SAIDA	180b5c58-43ed-495a-8dce-ec7135717675	e3d4d932-6a75-4fd1-9476-222eb5d88f5f	798172f1-d791-455c-bcdc-324ddc08919a	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	2026-06-21 03:17:11.403	2026-06-21 03:17:11.403
\.


--
-- Data for Name: pagamento_despesa_fixa; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.pagamento_despesa_fixa (id, despesa_fixa_id, mes, ano, pago, pago_em, criado_em, atualizado_em) FROM stdin;
a64c36c1-271f-4cdf-843f-2ca2cf05609c	987751e1-d941-4b80-b593-f5db4e3deca6	6	2026	t	2026-06-20 13:25:03.213	2026-06-20 13:25:03.214	2026-06-20 13:25:03.214
70cf4ea6-ac43-4160-bbec-42c2a7e8718e	174792eb-02eb-4c7a-b513-c87055fccccf	6	2026	t	2026-06-20 13:26:28.262	2026-06-20 13:26:28.263	2026-06-20 13:26:28.263
a37ebcb7-ed63-44a1-8b98-a751edfd9ab0	7c336387-e0de-454e-89e6-a7f3c85a2567	6	2026	t	2026-06-20 16:33:42.539	2026-06-20 16:33:42.54	2026-06-20 16:33:42.54
94f557d7-b0fc-4ffb-8a73-f94d808a4ca9	8238a6a9-dafe-485c-ae1f-4fb4830dc982	6	2026	t	2026-06-20 17:35:22.03	2026-06-09 13:11:32.51	2026-06-20 17:35:22.03
85fcb8dd-cb05-446d-a8e9-13c906ec575e	5fc706e3-bbc0-4bc2-879c-aa88132a190b	6	2026	t	2026-06-20 17:35:55.247	2026-06-20 17:35:55.248	2026-06-20 17:35:55.248
\.


--
-- Data for Name: pagamento_divida; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.pagamento_divida (id, divida_id, mes, ano, pago, pago_em, criado_em, atualizado_em) FROM stdin;
\.


--
-- Data for Name: pagamento_parcela; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.pagamento_parcela (id, compra_parcelada_id, numero_parcela, pago, pago_em, criado_em, atualizado_em) FROM stdin;
\.


--
-- Data for Name: parcela; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.parcela (id, compra_parcelada_id, numero, valor, data_cobranca, fatura_cartao_id, pago, pago_em, criado_em, atualizado_em) FROM stdin;
9e2391ba-156d-4b86-926b-e6a9dd1aabf3	fdae7bcb-b5d3-43f8-9b0b-bd929160a411	1	158.96	2025-09-27 03:00:00	73864874-eda6-499a-a28b-9f56cfb78291	t	2026-06-22 10:42:23.882	2026-06-22 10:42:23.804	2026-06-22 10:42:23.883
57bc95ed-a707-495b-8628-fe13b8be3963	fdae7bcb-b5d3-43f8-9b0b-bd929160a411	2	158.96	2025-10-27 03:00:00	d7332d67-f9eb-4d07-ac69-bde291ab1794	t	2026-06-22 10:42:23.892	2026-06-22 10:42:23.819	2026-06-22 10:42:23.893
62004c11-e903-4eed-85f4-fac17b684399	fdae7bcb-b5d3-43f8-9b0b-bd929160a411	3	158.96	2025-11-27 03:00:00	71ac9128-d26e-4ebc-9334-cd6763670ac6	t	2026-06-22 10:42:23.9	2026-06-22 10:42:23.826	2026-06-22 10:42:23.901
7c546394-ade2-4c5e-a9c5-3d4e33b7c36c	fdae7bcb-b5d3-43f8-9b0b-bd929160a411	4	158.96	2025-12-27 03:00:00	a0c2839a-f712-4389-9bf4-744fafa1713e	t	2026-06-22 10:42:23.907	2026-06-22 10:42:23.832	2026-06-22 10:42:23.908
063bf121-fbb9-4bfd-8671-a01ee398ac06	fdae7bcb-b5d3-43f8-9b0b-bd929160a411	5	158.96	2026-01-27 03:00:00	a85139bf-a2a2-4236-840d-edd2b9d0b6c7	t	2026-06-22 10:42:23.916	2026-06-22 10:42:23.839	2026-06-22 10:42:23.917
745b8cd1-b5a5-418b-89d2-2515a6666ced	fdae7bcb-b5d3-43f8-9b0b-bd929160a411	6	158.96	2026-02-27 03:00:00	8b998bca-5026-4f55-a098-cc6d8f92d4da	t	2026-06-22 10:42:23.923	2026-06-22 10:42:23.844	2026-06-22 10:42:23.924
b7bb6a46-f437-4e7e-bf53-3efafa4aed8c	fdae7bcb-b5d3-43f8-9b0b-bd929160a411	7	158.96	2026-03-27 03:00:00	90d63862-c650-444f-a5cd-94b7c35a1e9a	t	2026-06-22 10:42:23.932	2026-06-22 10:42:23.85	2026-06-22 10:42:23.932
3b2161a7-af44-4a97-aeb0-e37cc91b7f99	fdae7bcb-b5d3-43f8-9b0b-bd929160a411	8	158.96	2026-04-27 03:00:00	d978f359-e2f5-44f1-bb8d-40bbef72c970	t	2026-06-22 10:42:23.94	2026-06-22 10:42:23.855	2026-06-22 10:42:23.941
1db03731-1263-42d3-a0ca-26af00978aff	fdae7bcb-b5d3-43f8-9b0b-bd929160a411	9	158.96	2026-05-27 03:00:00	e643046f-9a9c-489a-8cb0-44b7789429df	t	2026-06-22 10:42:23.947	2026-06-22 10:42:23.861	2026-06-22 10:42:23.947
b2440d69-2003-4ee1-8aaf-5ca2fda55ca1	fdae7bcb-b5d3-43f8-9b0b-bd929160a411	10	158.96	2026-06-27 03:00:00	014d09c2-1294-4b58-a1c4-cf0790617faf	f	\N	2026-06-22 10:42:23.867	2026-06-22 10:42:23.956
7da92c88-8396-41f3-bccd-a61da532dccf	46702216-2837-4398-8c05-c6617499b575	1	50.00	2026-01-15 03:00:00	a85139bf-a2a2-4236-840d-edd2b9d0b6c7	t	2026-06-22 10:42:24.058	2026-06-22 10:42:24.017	2026-06-22 10:42:24.058
bc941618-0492-4f69-8c86-9c2acbf79b10	46702216-2837-4398-8c05-c6617499b575	2	50.00	2026-02-15 03:00:00	8b998bca-5026-4f55-a098-cc6d8f92d4da	t	2026-06-22 10:42:24.067	2026-06-22 10:42:24.022	2026-06-22 10:42:24.068
0a016ebc-84fe-4c9a-b83a-645dfabdd12b	46702216-2837-4398-8c05-c6617499b575	3	50.00	2026-03-15 03:00:00	90d63862-c650-444f-a5cd-94b7c35a1e9a	t	2026-06-22 10:42:24.074	2026-06-22 10:42:24.028	2026-06-22 10:42:24.074
ce816b13-79d9-4ba0-9c45-faaa623533d0	46702216-2837-4398-8c05-c6617499b575	4	50.00	2026-04-15 03:00:00	d978f359-e2f5-44f1-bb8d-40bbef72c970	t	2026-06-22 10:42:24.082	2026-06-22 10:42:24.033	2026-06-22 10:42:24.083
8e365049-db15-40f1-9b05-e07247ec788a	46702216-2837-4398-8c05-c6617499b575	5	50.00	2026-05-15 03:00:00	e643046f-9a9c-489a-8cb0-44b7789429df	t	2026-06-22 10:42:24.089	2026-06-22 10:42:24.039	2026-06-22 10:42:24.09
7c6c42f6-b5c4-4432-afd5-edf256f1366a	46702216-2837-4398-8c05-c6617499b575	6	50.00	2026-06-15 03:00:00	014d09c2-1294-4b58-a1c4-cf0790617faf	f	\N	2026-06-22 10:42:24.045	2026-06-22 10:42:24.096
580fd247-9ea6-4c06-84f2-946bc4f56bb6	0cc1cfaa-5c25-4031-b840-4af9c5f15bf7	1	40.00	2026-03-17 03:00:00	90d63862-c650-444f-a5cd-94b7c35a1e9a	t	2026-06-22 10:42:24.139	2026-06-22 10:42:24.123	2026-06-22 10:42:24.14
0451075f-faa5-4c33-8120-295adf8ca119	0cc1cfaa-5c25-4031-b840-4af9c5f15bf7	2	40.00	2026-04-17 03:00:00	d978f359-e2f5-44f1-bb8d-40bbef72c970	t	2026-06-22 10:42:24.146	2026-06-22 10:42:24.128	2026-06-22 10:42:24.147
00cb8267-cd64-4d5f-8159-e7565498bea1	085be4d4-b60e-4774-854a-fb04fa335ca1	1	124.00	2025-11-25 03:00:00	ff8408cf-7f9c-4386-bc12-1250d3326d57	t	2026-06-22 10:42:24.277	2026-06-22 10:42:24.225	2026-06-22 10:42:24.277
b4e28caf-d849-4aff-885a-22400694f76c	085be4d4-b60e-4774-854a-fb04fa335ca1	2	124.00	2025-12-25 03:00:00	cd4a31d8-7390-406c-9081-caf85758a75a	t	2026-06-22 10:42:24.285	2026-06-22 10:42:24.229	2026-06-22 10:42:24.286
b308a0e3-dc1d-4d83-b785-b5ea2d4a55ff	085be4d4-b60e-4774-854a-fb04fa335ca1	3	124.00	2026-01-25 03:00:00	568bfa2a-3a83-42a9-a647-e73268d8a5b8	t	2026-06-22 10:42:24.292	2026-06-22 10:42:24.234	2026-06-22 10:42:24.292
25d6cc69-74d2-41dc-ae72-c6eca4d6b95f	085be4d4-b60e-4774-854a-fb04fa335ca1	4	124.00	2026-02-25 03:00:00	c65a5660-d13b-4065-a089-4be12bb0160b	t	2026-06-22 10:42:24.301	2026-06-22 10:42:24.24	2026-06-22 10:42:24.302
13146915-534e-4377-b53f-1b960d255c18	085be4d4-b60e-4774-854a-fb04fa335ca1	5	124.00	2026-03-25 03:00:00	8d48d87b-b488-423b-a767-84bfe3214c5a	t	2026-06-22 10:42:24.308	2026-06-22 10:42:24.245	2026-06-22 10:42:24.309
32b1741c-e6ab-4b11-b0ea-779a7b4075c1	085be4d4-b60e-4774-854a-fb04fa335ca1	6	124.00	2026-04-25 03:00:00	87b58304-6441-4ba2-bd86-2c621fefd2f8	t	2026-06-22 10:42:24.314	2026-06-22 10:42:24.25	2026-06-22 10:42:24.315
7aef2681-26bd-45b9-994b-9ead0e4bbb29	085be4d4-b60e-4774-854a-fb04fa335ca1	7	124.00	2026-05-25 03:00:00	7f600093-d24d-47cf-b864-abf89663b1d7	t	2026-06-22 10:42:24.321	2026-06-22 10:42:24.254	2026-06-22 10:42:24.322
41254aae-484d-418a-a8a0-671baad61e35	085be4d4-b60e-4774-854a-fb04fa335ca1	8	124.00	2026-06-25 03:00:00	996f468b-b07f-434c-9f5d-372e36305e7a	f	\N	2026-06-22 10:42:24.258	2026-06-22 10:42:24.328
ded64383-78dc-4d52-ab65-c84df3320315	085be4d4-b60e-4774-854a-fb04fa335ca1	9	124.00	2026-07-25 03:00:00	d84f1c82-2ff0-44f6-97b9-ce176a9b3136	f	\N	2026-06-22 10:42:24.263	2026-06-22 10:42:24.335
0259fdb1-777a-45e9-a28c-d3e6d2aa4e5c	085be4d4-b60e-4774-854a-fb04fa335ca1	10	124.00	2026-08-25 03:00:00	b235f387-3e08-47bb-80d4-fed713b8e1e9	f	\N	2026-06-22 10:42:24.267	2026-06-22 10:42:24.342
53413730-9d96-4d30-a065-8b8d4d35e589	4ddddb35-3015-46fa-8757-f205e5a17aad	1	56.23	2025-05-11 03:00:00	639b6f97-db4b-4638-a4bb-8461d1e07cd5	t	2026-06-22 10:42:24.452	2026-06-22 10:42:24.406	2026-06-22 10:42:24.453
0ebe300c-be60-47f8-915b-161aab6cfa0b	4ddddb35-3015-46fa-8757-f205e5a17aad	2	56.23	2025-06-11 03:00:00	098b0f6c-9c69-4a02-9b22-e19ffcaec3ed	t	2026-06-22 10:42:24.46	2026-06-22 10:42:24.413	2026-06-22 10:42:24.46
b0804951-698c-4a2f-8566-3aafaa73fef5	4ddddb35-3015-46fa-8757-f205e5a17aad	3	56.23	2025-07-11 03:00:00	0e1563ea-082a-4770-a56d-f6e97f7abedf	t	2026-06-22 10:42:24.466	2026-06-22 10:42:24.418	2026-06-22 10:42:24.466
009f67fa-387a-4872-b9a8-2c58242866b8	4ddddb35-3015-46fa-8757-f205e5a17aad	4	56.23	2025-08-11 03:00:00	b7d58abf-0251-417f-b9ec-586c4a86bbab	t	2026-06-22 10:42:24.472	2026-06-22 10:42:24.423	2026-06-22 10:42:24.472
728f4285-67a6-4c87-ae5a-7075e7f37073	4ddddb35-3015-46fa-8757-f205e5a17aad	5	56.23	2025-09-11 03:00:00	15d7c2a2-598c-4d88-a7b9-e4880fc1d269	t	2026-06-22 10:42:24.479	2026-06-22 10:42:24.427	2026-06-22 10:42:24.479
6ae11d45-dce8-4ba4-be27-5a8cb8291c20	4ddddb35-3015-46fa-8757-f205e5a17aad	6	56.23	2025-10-11 03:00:00	2c23b3b8-3934-4c59-a037-80dce526a92b	t	2026-06-22 10:42:24.485	2026-06-22 10:42:24.432	2026-06-22 10:42:24.486
ed9b7000-f260-4ef1-a83a-0458e41465a4	4ddddb35-3015-46fa-8757-f205e5a17aad	7	56.23	2025-11-11 03:00:00	ff8408cf-7f9c-4386-bc12-1250d3326d57	t	2026-06-22 10:42:24.492	2026-06-22 10:42:24.436	2026-06-22 10:42:24.493
746349c3-9441-4c98-9f00-6f85eb401bed	4ddddb35-3015-46fa-8757-f205e5a17aad	8	56.23	2025-12-11 03:00:00	cd4a31d8-7390-406c-9081-caf85758a75a	t	2026-06-22 10:42:24.499	2026-06-22 10:42:24.441	2026-06-22 10:42:24.5
93983b46-c962-41e6-aa0d-cd73a38f01b5	402b3d7a-83d4-423b-95ab-bcf51b948850	1	264.97	2026-06-05 03:00:00	b813d810-85a1-417e-b7d5-92aeb65d0525	t	2026-06-22 10:42:24.531	2026-06-22 10:42:24.518	2026-06-22 10:42:24.531
167c4e52-2217-413d-bdb0-36e4928ce493	ad8c99cf-347f-4ec6-8af5-fd7920a066bc	1	8.99	2026-02-14 03:00:00	\N	f	\N	2026-06-22 10:42:24.539	2026-06-22 10:42:24.539
9a916ec1-aaaf-415d-894c-605a69c733e1	ad8c99cf-347f-4ec6-8af5-fd7920a066bc	2	8.99	2026-03-14 03:00:00	\N	f	\N	2026-06-22 10:42:24.546	2026-06-22 10:42:24.546
af0b0add-58da-4380-8fa3-26117ef21fa2	ad8c99cf-347f-4ec6-8af5-fd7920a066bc	3	8.99	2026-04-14 03:00:00	\N	f	\N	2026-06-22 10:42:24.551	2026-06-22 10:42:24.551
26ed56a1-984c-41da-85c1-6f60b7927a87	ad8c99cf-347f-4ec6-8af5-fd7920a066bc	4	8.99	2026-05-14 03:00:00	\N	f	\N	2026-06-22 10:42:24.555	2026-06-22 10:42:24.555
475f881f-334b-43f2-8c99-0f597b5229f3	ad8c99cf-347f-4ec6-8af5-fd7920a066bc	5	8.99	2026-06-14 03:00:00	\N	f	\N	2026-06-22 10:42:24.56	2026-06-22 10:42:24.56
d600064b-1830-4ef9-9503-97fbbc81eba0	ad8c99cf-347f-4ec6-8af5-fd7920a066bc	6	8.99	2026-07-14 03:00:00	\N	f	\N	2026-06-22 10:42:24.564	2026-06-22 10:42:24.564
2969e539-2a31-4585-a41d-874b884f70e8	ad8c99cf-347f-4ec6-8af5-fd7920a066bc	7	8.99	2026-08-14 03:00:00	\N	f	\N	2026-06-22 10:42:24.569	2026-06-22 10:42:24.569
de7531b9-a1b3-4441-953d-add5588ac9df	ad8c99cf-347f-4ec6-8af5-fd7920a066bc	8	8.99	2026-09-14 03:00:00	\N	f	\N	2026-06-22 10:42:24.573	2026-06-22 10:42:24.573
01d09573-84ca-480c-a715-578e1155ee72	ad8c99cf-347f-4ec6-8af5-fd7920a066bc	9	8.99	2026-10-14 03:00:00	\N	f	\N	2026-06-22 10:42:24.577	2026-06-22 10:42:24.577
7b52dee9-a95a-41a8-b53f-a4a60e5562e1	ad8c99cf-347f-4ec6-8af5-fd7920a066bc	10	8.99	2026-11-14 03:00:00	\N	f	\N	2026-06-22 10:42:24.582	2026-06-22 10:42:24.582
0ce6c395-2161-4292-8dee-da0c1122a948	ad8c99cf-347f-4ec6-8af5-fd7920a066bc	11	8.99	2026-12-14 03:00:00	\N	f	\N	2026-06-22 10:42:24.586	2026-06-22 10:42:24.586
ccfa2d6f-c3f3-407f-86f7-cd7d2e2cde5f	ad8c99cf-347f-4ec6-8af5-fd7920a066bc	12	8.99	2027-01-14 03:00:00	\N	f	\N	2026-06-22 10:42:24.591	2026-06-22 10:42:24.591
8d481a74-77a0-4656-83b6-c3328d87e17b	798172f1-d791-455c-bcdc-324ddc08919a	1	104.46	2026-01-08 03:00:00	26a9b5bc-001d-4ca0-8d18-8b189a606cd1	t	2026-06-22 10:42:24.652	2026-06-22 10:42:24.627	2026-06-22 10:42:24.653
2a2a65f7-9cd9-47f2-8b35-fb74e59a9d76	798172f1-d791-455c-bcdc-324ddc08919a	2	104.46	2026-02-08 03:00:00	60b8bcf2-ec94-40d1-bab0-07bbefe29b13	t	2026-06-22 10:42:24.66	2026-06-22 10:42:24.632	2026-06-22 10:42:24.661
28e769f3-4cc8-475a-a502-437b917d714c	798172f1-d791-455c-bcdc-324ddc08919a	3	104.46	2026-03-08 03:00:00	a4ee4bb6-7df4-4c01-b011-ba77eb1ba733	t	2026-06-22 10:42:24.666	2026-06-22 10:42:24.637	2026-06-22 10:42:24.667
054b6a18-1222-41ad-87d3-5bc909b9416a	798172f1-d791-455c-bcdc-324ddc08919a	4	104.46	2026-04-08 03:00:00	fa4488a2-5650-45ec-89ea-2ea84814d555	t	2026-06-22 10:42:24.673	2026-06-22 10:42:24.642	2026-06-22 10:42:24.673
c600a465-1d54-41c9-a330-895b38ed6c6b	bfd7eec0-a05a-4558-9190-3a85a231bc06	1	161.96	2026-06-03 03:00:00	7f600093-d24d-47cf-b864-abf89663b1d7	t	2026-06-22 10:42:24.795	2026-06-22 10:42:24.747	2026-06-22 10:42:24.795
110bd7d1-b0b8-44d3-bd3b-019a793d6104	bfd7eec0-a05a-4558-9190-3a85a231bc06	2	161.96	2026-07-03 03:00:00	996f468b-b07f-434c-9f5d-372e36305e7a	f	\N	2026-06-22 10:42:24.751	2026-06-22 10:42:24.805
4a89b80d-9f40-46f9-bcbc-befb7d7e17a8	bfd7eec0-a05a-4558-9190-3a85a231bc06	3	161.96	2026-08-03 03:00:00	d84f1c82-2ff0-44f6-97b9-ce176a9b3136	f	\N	2026-06-22 10:42:24.755	2026-06-22 10:42:24.812
34829f96-22bc-44da-bae1-06734e59bd75	bfd7eec0-a05a-4558-9190-3a85a231bc06	4	161.96	2026-09-03 03:00:00	b235f387-3e08-47bb-80d4-fed713b8e1e9	f	\N	2026-06-22 10:42:24.761	2026-06-22 10:42:24.819
635def87-5477-4b88-b975-94e744c60e47	bfd7eec0-a05a-4558-9190-3a85a231bc06	5	161.96	2026-10-03 03:00:00	2e0c54f2-f9d8-4d08-8a73-d6bf8fa2c943	f	\N	2026-06-22 10:42:24.765	2026-06-22 10:42:24.825
994fc2e2-db3a-4943-a7cf-2f8245ea66b2	bfd7eec0-a05a-4558-9190-3a85a231bc06	6	161.96	2026-11-03 03:00:00	8949c2d9-78c0-4f12-a2fd-18136fa75eab	f	\N	2026-06-22 10:42:24.769	2026-06-22 10:42:24.832
588d0c3a-8e25-49a7-a430-3f3ac5371e76	bfd7eec0-a05a-4558-9190-3a85a231bc06	7	161.96	2026-12-03 03:00:00	d4777f9f-e133-47c3-b08e-cbb3c3b694a5	f	\N	2026-06-22 10:42:24.773	2026-06-22 10:42:24.839
76507d33-f338-4138-a763-da865be96e71	bfd7eec0-a05a-4558-9190-3a85a231bc06	8	161.96	2027-01-03 03:00:00	59df62da-f86b-47f1-99f8-4dbd381d9f55	f	\N	2026-06-22 10:42:24.777	2026-06-22 10:42:24.845
e7a0cc26-dc46-42c9-987b-cbe0c5c9d47b	bfd7eec0-a05a-4558-9190-3a85a231bc06	9	161.96	2027-02-03 03:00:00	26c52ae3-9b89-478e-9d99-ace993c09923	f	\N	2026-06-22 10:42:24.781	2026-06-22 10:42:24.852
4850a0e8-7dcf-444f-b515-b487796ecfde	bfd7eec0-a05a-4558-9190-3a85a231bc06	10	161.96	2027-03-03 03:00:00	d32a9c8c-9631-441f-b8a5-6b412fea48d0	f	\N	2026-06-22 10:42:24.786	2026-06-22 10:42:24.858
75b229c9-92e7-43a0-a4cb-9b12fb9178e0	2402f6cd-6b3e-4be7-a586-3b220090f3f4	1	68.00	2026-01-15 03:00:00	a85139bf-a2a2-4236-840d-edd2b9d0b6c7	t	2026-06-22 10:42:24.908	2026-06-22 10:42:24.89	2026-06-22 10:42:24.909
45e40620-5368-4700-8047-77ea4dcdd4be	2402f6cd-6b3e-4be7-a586-3b220090f3f4	2	68.00	2026-02-15 03:00:00	8b998bca-5026-4f55-a098-cc6d8f92d4da	t	2026-06-22 10:42:24.915	2026-06-22 10:42:24.894	2026-06-22 10:42:24.916
f50305b9-2c24-4472-b68e-a090191c0260	2402f6cd-6b3e-4be7-a586-3b220090f3f4	3	68.00	2026-03-15 03:00:00	90d63862-c650-444f-a5cd-94b7c35a1e9a	t	2026-06-22 10:42:24.922	2026-06-22 10:42:24.898	2026-06-22 10:42:24.922
830733e6-f506-4203-9f7c-2dc302871d35	147ea5a0-28e4-46ab-8591-594ed8ba4518	1	53.31	2025-09-10 03:00:00	15d7c2a2-598c-4d88-a7b9-e4880fc1d269	t	2026-06-22 10:42:25.027	2026-06-22 10:42:24.985	2026-06-22 10:42:25.028
2400f4fd-fb58-4f7d-9490-e4f886ded170	147ea5a0-28e4-46ab-8591-594ed8ba4518	2	53.31	2025-10-10 03:00:00	2c23b3b8-3934-4c59-a037-80dce526a92b	t	2026-06-22 10:42:25.036	2026-06-22 10:42:24.989	2026-06-22 10:42:25.037
d8c96776-7dc6-47c0-a941-aea4982ffb58	147ea5a0-28e4-46ab-8591-594ed8ba4518	3	53.31	2025-11-10 03:00:00	ff8408cf-7f9c-4386-bc12-1250d3326d57	t	2026-06-22 10:42:25.045	2026-06-22 10:42:24.993	2026-06-22 10:42:25.046
a9d64671-f666-417d-bf1e-d7b6c5a88c58	147ea5a0-28e4-46ab-8591-594ed8ba4518	4	53.31	2025-12-10 03:00:00	cd4a31d8-7390-406c-9081-caf85758a75a	t	2026-06-22 10:42:25.054	2026-06-22 10:42:24.997	2026-06-22 10:42:25.054
2b986e94-2740-435b-988b-ed34caf7fd18	147ea5a0-28e4-46ab-8591-594ed8ba4518	5	53.31	2026-01-10 03:00:00	568bfa2a-3a83-42a9-a647-e73268d8a5b8	t	2026-06-22 10:42:25.061	2026-06-22 10:42:25.002	2026-06-22 10:42:25.062
fb1646a0-f584-46f4-9366-4bf7601443fd	147ea5a0-28e4-46ab-8591-594ed8ba4518	6	53.31	2026-02-10 03:00:00	c65a5660-d13b-4065-a089-4be12bb0160b	t	2026-06-22 10:42:25.068	2026-06-22 10:42:25.007	2026-06-22 10:42:25.069
8398a716-7e67-4698-9dc6-245baa23f05d	147ea5a0-28e4-46ab-8591-594ed8ba4518	7	53.31	2026-03-10 03:00:00	8d48d87b-b488-423b-a767-84bfe3214c5a	t	2026-06-22 10:42:25.075	2026-06-22 10:42:25.012	2026-06-22 10:42:25.075
ea0852c9-51c4-4cb3-8e59-77fbdc9f4d3c	147ea5a0-28e4-46ab-8591-594ed8ba4518	8	53.31	2026-04-10 03:00:00	87b58304-6441-4ba2-bd86-2c621fefd2f8	t	2026-06-22 10:42:25.081	2026-06-22 10:42:25.017	2026-06-22 10:42:25.082
e929ea40-6926-4237-9108-a171dd496888	c665c009-c5ec-44ac-a39c-e88322efdaa0	1	62.90	2026-01-13 03:00:00	60b8bcf2-ec94-40d1-bab0-07bbefe29b13	t	2026-06-22 10:42:25.225	2026-06-22 10:42:25.17	2026-06-22 10:42:25.226
1af1621a-94ff-426e-9c7e-e8b170a94c3e	c665c009-c5ec-44ac-a39c-e88322efdaa0	2	62.90	2026-02-13 03:00:00	a4ee4bb6-7df4-4c01-b011-ba77eb1ba733	t	2026-06-22 10:42:25.234	2026-06-22 10:42:25.175	2026-06-22 10:42:25.234
f3bce79f-c258-41f1-a6d4-50430b627a94	c665c009-c5ec-44ac-a39c-e88322efdaa0	3	62.90	2026-03-13 03:00:00	fa4488a2-5650-45ec-89ea-2ea84814d555	t	2026-06-22 10:42:25.241	2026-06-22 10:42:25.18	2026-06-22 10:42:25.242
0b87b530-e379-4d8a-aefa-4be2104a52d7	c665c009-c5ec-44ac-a39c-e88322efdaa0	4	62.90	2026-04-13 03:00:00	5def22e3-f06b-4cf6-9014-6dac0f554cfb	t	2026-06-22 10:42:25.249	2026-06-22 10:42:25.184	2026-06-22 10:42:25.25
82dbd634-c836-4111-98ef-b53efc216a08	c665c009-c5ec-44ac-a39c-e88322efdaa0	5	62.90	2026-05-13 03:00:00	b813d810-85a1-417e-b7d5-92aeb65d0525	t	2026-06-22 10:42:25.256	2026-06-22 10:42:25.189	2026-06-22 10:42:25.257
8ccccb25-d767-4f88-9eab-0b92eed3d7cf	c665c009-c5ec-44ac-a39c-e88322efdaa0	6	62.90	2026-06-13 03:00:00	ff223ae7-d5ce-4a2c-9395-68f67ae7a4b5	f	\N	2026-06-22 10:42:25.193	2026-06-22 10:42:25.264
92e05891-1486-4775-9fc6-e2827634250f	c665c009-c5ec-44ac-a39c-e88322efdaa0	7	62.90	2026-07-13 03:00:00	42b17c54-797d-4c52-8a63-ff01dac516c4	f	\N	2026-06-22 10:42:25.198	2026-06-22 10:42:25.271
d4614ba9-ec4e-4c4c-a94a-f9489cbadb9d	c665c009-c5ec-44ac-a39c-e88322efdaa0	8	62.90	2026-08-13 03:00:00	85dd5a9b-568d-42d2-8fde-4e73ef42b1e9	f	\N	2026-06-22 10:42:25.205	2026-06-22 10:42:25.278
d401ba69-e166-4573-a18c-348da187510b	c665c009-c5ec-44ac-a39c-e88322efdaa0	9	62.90	2026-09-13 03:00:00	c52b943c-4180-4af1-bc15-2c53561f63aa	f	\N	2026-06-22 10:42:25.21	2026-06-22 10:42:25.285
19b8f55b-6142-4682-a795-2bf20f616a0f	c665c009-c5ec-44ac-a39c-e88322efdaa0	10	62.90	2026-10-13 03:00:00	9714141d-2839-410c-a1c8-54e4606d58c7	f	\N	2026-06-22 10:42:25.214	2026-06-22 10:42:25.295
84aa324c-4422-4829-8f47-8fd0a37bde43	261f209d-98b2-44db-9479-2128d0a39918	1	282.95	2026-03-04 03:00:00	a4ee4bb6-7df4-4c01-b011-ba77eb1ba733	t	2026-06-22 10:42:25.335	2026-06-22 10:42:25.322	2026-06-22 10:42:25.336
a415c60b-cec4-47da-96a2-e4f8a597f503	261f209d-98b2-44db-9479-2128d0a39918	2	282.95	2026-04-04 03:00:00	fa4488a2-5650-45ec-89ea-2ea84814d555	t	2026-06-22 10:42:25.344	2026-06-22 10:42:25.326	2026-06-22 10:42:25.344
b701ae10-6ae7-456f-9d72-aba31b59d766	c4898061-4556-49fc-bc65-3eb3da62f231	1	60.00	2026-06-05 03:00:00	b813d810-85a1-417e-b7d5-92aeb65d0525	t	2026-06-22 10:42:25.382	2026-06-22 10:42:25.368	2026-06-22 10:42:25.382
7ddda813-a7ee-4f2c-96ca-e4b23f3168e0	c4898061-4556-49fc-bc65-3eb3da62f231	2	60.00	2026-07-05 03:00:00	ff223ae7-d5ce-4a2c-9395-68f67ae7a4b5	f	\N	2026-06-22 10:42:25.372	2026-06-22 10:42:25.39
892d4036-021c-4780-bf16-019baef12865	5bb15042-4a75-482c-827c-dd0925a7adc1	1	34.03	2026-06-08 03:00:00	e643046f-9a9c-489a-8cb0-44b7789429df	t	2026-06-22 10:42:25.464	2026-06-22 10:42:25.436	2026-06-22 10:42:25.465
1cb9bb79-cbae-4b65-b0bf-212f10181e92	5bb15042-4a75-482c-827c-dd0925a7adc1	2	34.03	2026-07-08 03:00:00	014d09c2-1294-4b58-a1c4-cf0790617faf	f	\N	2026-06-22 10:42:25.441	2026-06-22 10:42:25.473
e40565c6-4a30-4824-aecb-6a26fefd9fc4	5bb15042-4a75-482c-827c-dd0925a7adc1	3	34.03	2026-08-08 03:00:00	6c270f40-0004-418b-af58-f0d13da3ebfa	f	\N	2026-06-22 10:42:25.445	2026-06-22 10:42:25.479
e2719acb-a9e6-43bc-be28-58f4f183128d	5bb15042-4a75-482c-827c-dd0925a7adc1	4	34.03	2026-09-08 03:00:00	367fd4c8-01b8-4da7-9d90-9346c8e6a031	f	\N	2026-06-22 10:42:25.449	2026-06-22 10:42:25.486
dc7407b2-5a6f-4139-b76a-4499e23523a3	5bb15042-4a75-482c-827c-dd0925a7adc1	5	34.03	2026-10-08 03:00:00	02b61924-c1c8-4dc8-a7ff-1e8494be0694	f	\N	2026-06-22 10:42:25.454	2026-06-22 10:42:25.492
8a2b65fe-c690-4ec0-813e-e8a5e353d0ef	a58441eb-de6b-4985-a310-bf95eceb4827	1	80.00	2026-05-08 03:00:00	d978f359-e2f5-44f1-bb8d-40bbef72c970	t	2026-06-22 10:42:25.53	2026-06-22 10:42:25.516	2026-06-22 10:42:25.531
995f3fdf-bd6c-4f2a-ba38-dc13e95a1a60	a58441eb-de6b-4985-a310-bf95eceb4827	2	80.00	2026-06-08 03:00:00	e643046f-9a9c-489a-8cb0-44b7789429df	t	2026-06-22 10:42:25.538	2026-06-22 10:42:25.521	2026-06-22 10:42:25.539
dec96129-a86a-4831-b988-8a60dd263aa6	a93eba6f-5c38-4a4d-8b66-ca01d61f931c	1	62.15	2026-03-17 03:00:00	90d63862-c650-444f-a5cd-94b7c35a1e9a	t	2026-06-22 10:42:25.578	2026-06-22 10:42:25.565	2026-06-22 10:42:25.579
e6b0209f-2847-4de4-914e-bf4638ba8ae5	a93eba6f-5c38-4a4d-8b66-ca01d61f931c	2	62.15	2026-04-17 03:00:00	d978f359-e2f5-44f1-bb8d-40bbef72c970	t	2026-06-22 10:42:25.586	2026-06-22 10:42:25.57	2026-06-22 10:42:25.586
789cd27d-32ed-498e-82a4-8463d3b23a7f	b3233fdc-92b0-43e8-8476-8343b6202825	1	300.00	2026-06-11 03:00:00	\N	f	\N	2026-06-22 10:42:25.593	2026-06-22 10:42:25.593
fc55dd79-9ef3-41bb-bb0d-a34e758796de	b3233fdc-92b0-43e8-8476-8343b6202825	2	300.00	2026-07-11 03:00:00	\N	f	\N	2026-06-22 10:42:25.597	2026-06-22 10:42:25.597
a416b02e-2227-493c-a8f4-38a971067ca5	b3233fdc-92b0-43e8-8476-8343b6202825	3	300.00	2026-08-11 03:00:00	\N	f	\N	2026-06-22 10:42:25.601	2026-06-22 10:42:25.601
0516605a-62ad-4913-bce0-b831a6d0d347	b3233fdc-92b0-43e8-8476-8343b6202825	4	300.00	2026-09-11 03:00:00	\N	f	\N	2026-06-22 10:42:25.605	2026-06-22 10:42:25.605
dc36c050-fccb-430a-8d7b-316612ab3bea	b3233fdc-92b0-43e8-8476-8343b6202825	5	300.00	2026-10-11 03:00:00	\N	f	\N	2026-06-22 10:42:25.609	2026-06-22 10:42:25.609
8c6061e1-affb-45b6-a3fe-d8b06281583e	b3233fdc-92b0-43e8-8476-8343b6202825	6	300.00	2026-11-11 03:00:00	\N	f	\N	2026-06-22 10:42:25.613	2026-06-22 10:42:25.613
12d26c9a-972d-4f2e-a75a-8927b84f2ce7	b3233fdc-92b0-43e8-8476-8343b6202825	7	300.00	2026-12-11 03:00:00	\N	f	\N	2026-06-22 10:42:25.617	2026-06-22 10:42:25.617
7486c1c5-f695-41cc-88b8-9ae2ae444fbf	bc48693e-adee-4efa-aee7-73e809138836	1	129.66	2026-05-14 03:00:00	e643046f-9a9c-489a-8cb0-44b7789429df	t	2026-06-22 10:42:25.693	2026-06-22 10:42:25.667	2026-06-22 10:42:25.694
2cbef9a8-133a-420d-9277-af647fdecc58	bc48693e-adee-4efa-aee7-73e809138836	2	129.66	2026-06-14 03:00:00	014d09c2-1294-4b58-a1c4-cf0790617faf	f	\N	2026-06-22 10:42:25.671	2026-06-22 10:42:25.702
027a5a73-970c-46fe-ba63-3a378046f937	bc48693e-adee-4efa-aee7-73e809138836	3	129.66	2026-07-14 03:00:00	6c270f40-0004-418b-af58-f0d13da3ebfa	f	\N	2026-06-22 10:42:25.676	2026-06-22 10:42:25.71
ee77a3b1-40f2-40c3-bc64-8090083c6d1c	bc48693e-adee-4efa-aee7-73e809138836	4	129.66	2026-08-14 03:00:00	367fd4c8-01b8-4da7-9d90-9346c8e6a031	f	\N	2026-06-22 10:42:25.68	2026-06-22 10:42:25.717
a8418aec-7bb1-4125-b7cb-6164138be3d8	bc48693e-adee-4efa-aee7-73e809138836	5	129.66	2026-09-14 03:00:00	02b61924-c1c8-4dc8-a7ff-1e8494be0694	f	\N	2026-06-22 10:42:25.685	2026-06-22 10:42:25.723
a5b47450-d35a-4d3e-a970-21c4c422e30e	89f7c3ab-2bcc-4f8f-ae4c-acbbc9bf56b1	1	55.58	2025-11-11 03:00:00	\N	f	\N	2026-06-22 10:42:25.73	2026-06-22 10:42:25.73
718c4172-30c4-47ae-879a-c0b7377a410b	89f7c3ab-2bcc-4f8f-ae4c-acbbc9bf56b1	2	55.58	2025-12-11 03:00:00	\N	f	\N	2026-06-22 10:42:25.734	2026-06-22 10:42:25.734
9b657aa5-0912-450c-9ee5-77112fe236cf	89f7c3ab-2bcc-4f8f-ae4c-acbbc9bf56b1	3	55.58	2026-01-11 03:00:00	\N	f	\N	2026-06-22 10:42:25.739	2026-06-22 10:42:25.739
795e732e-c98b-4077-92e8-3bd1904e826d	89f7c3ab-2bcc-4f8f-ae4c-acbbc9bf56b1	4	55.58	2026-02-11 03:00:00	\N	f	\N	2026-06-22 10:42:25.744	2026-06-22 10:42:25.744
83bc0f45-72dc-4e11-867c-61593fa154f7	89f7c3ab-2bcc-4f8f-ae4c-acbbc9bf56b1	5	55.58	2026-03-11 03:00:00	\N	f	\N	2026-06-22 10:42:25.748	2026-06-22 10:42:25.748
93b3a88f-e617-4703-bc4c-74fc3147a616	89f7c3ab-2bcc-4f8f-ae4c-acbbc9bf56b1	6	55.58	2026-04-11 03:00:00	\N	f	\N	2026-06-22 10:42:25.755	2026-06-22 10:42:25.755
9f2d85bd-ee45-4cd9-b5e0-d9af5bb4de07	89f7c3ab-2bcc-4f8f-ae4c-acbbc9bf56b1	7	55.58	2026-05-11 03:00:00	\N	f	\N	2026-06-22 10:42:25.759	2026-06-22 10:42:25.759
5d00dc14-8f71-4325-a2ac-964f7e8c3d25	89f7c3ab-2bcc-4f8f-ae4c-acbbc9bf56b1	8	55.58	2026-06-11 03:00:00	\N	f	\N	2026-06-22 10:42:25.763	2026-06-22 10:42:25.763
b42dfdee-e0aa-415c-bb5f-f21173d2e928	89f7c3ab-2bcc-4f8f-ae4c-acbbc9bf56b1	9	55.58	2026-07-11 03:00:00	\N	f	\N	2026-06-22 10:42:25.768	2026-06-22 10:42:25.768
2eeee56c-a7e7-4792-b19d-8c8cfa6a4f97	d29d85e1-59f9-4016-bb1d-8749a8de6653	1	360.34	2026-06-17 03:00:00	ff223ae7-d5ce-4a2c-9395-68f67ae7a4b5	f	\N	2026-06-22 10:42:25.785	2026-06-22 10:42:25.794
837106a6-04ee-4d79-b64e-2888cfb3bd73	6f4690a4-9840-40ee-9e7a-069f825db96d	1	187.50	2026-06-17 03:00:00	014d09c2-1294-4b58-a1c4-cf0790617faf	f	\N	2026-06-22 10:42:25.833	2026-06-22 10:42:25.855
b93dd329-db91-4ba7-8a40-aaee30a0a7c8	6f4690a4-9840-40ee-9e7a-069f825db96d	2	187.50	2026-07-17 03:00:00	6c270f40-0004-418b-af58-f0d13da3ebfa	f	\N	2026-06-22 10:42:25.837	2026-06-22 10:42:25.863
e4207d80-f63f-4258-b6d6-0e90cecdf77f	6f4690a4-9840-40ee-9e7a-069f825db96d	3	187.50	2026-08-17 03:00:00	367fd4c8-01b8-4da7-9d90-9346c8e6a031	f	\N	2026-06-22 10:42:25.842	2026-06-22 10:42:25.87
51573b25-82c1-4613-9b2d-c194d0351480	6f4690a4-9840-40ee-9e7a-069f825db96d	4	187.50	2026-09-17 03:00:00	02b61924-c1c8-4dc8-a7ff-1e8494be0694	f	\N	2026-06-22 10:42:25.846	2026-06-22 10:42:25.876
9dc96f4a-4756-41be-9f08-0adafbcbbdc8	80b08668-1d69-450d-822b-aeb1d1e6344e	1	26.62	2026-06-17 03:00:00	ff223ae7-d5ce-4a2c-9395-68f67ae7a4b5	f	\N	2026-06-22 10:42:25.927	2026-06-22 10:42:25.962
bade325c-2abd-4324-8121-7cbbb12532d2	80b08668-1d69-450d-822b-aeb1d1e6344e	2	26.62	2026-07-17 03:00:00	42b17c54-797d-4c52-8a63-ff01dac516c4	f	\N	2026-06-22 10:42:25.932	2026-06-22 10:42:25.969
b19ff8c8-b6cb-4b67-8f14-a525ae6ec13b	80b08668-1d69-450d-822b-aeb1d1e6344e	3	26.62	2026-08-17 03:00:00	85dd5a9b-568d-42d2-8fde-4e73ef42b1e9	f	\N	2026-06-22 10:42:25.938	2026-06-22 10:42:25.976
39c6a6fc-e6c0-4eed-b47d-716b21bd27e4	80b08668-1d69-450d-822b-aeb1d1e6344e	4	26.62	2026-09-17 03:00:00	c52b943c-4180-4af1-bc15-2c53561f63aa	f	\N	2026-06-22 10:42:25.943	2026-06-22 10:42:25.982
0c34184a-34cc-494a-8cb5-026c25d0812f	80b08668-1d69-450d-822b-aeb1d1e6344e	5	26.62	2026-10-17 03:00:00	9714141d-2839-410c-a1c8-54e4606d58c7	f	\N	2026-06-22 10:42:25.948	2026-06-22 10:42:25.989
f9647461-4c5d-4197-ac2a-d0ac5252527d	80b08668-1d69-450d-822b-aeb1d1e6344e	6	26.62	2026-11-17 03:00:00	76c9b607-82bf-45f2-9cf1-49b1f25763cd	f	\N	2026-06-22 10:42:25.952	2026-06-22 10:42:25.995
828cf072-6b8d-4362-bee1-829b1725d4ee	f8944d77-df87-4a33-8135-9532d0c0d046	1	47.13	2026-05-13 03:00:00	b813d810-85a1-417e-b7d5-92aeb65d0525	t	2026-06-22 10:42:26.054	2026-06-22 10:42:26.031	2026-06-22 10:42:26.054
57f2d941-c0c0-4fb1-8959-0b2c80b8094a	f8944d77-df87-4a33-8135-9532d0c0d046	2	47.13	2026-06-13 03:00:00	ff223ae7-d5ce-4a2c-9395-68f67ae7a4b5	f	\N	2026-06-22 10:42:26.035	2026-06-22 10:42:26.062
914468cf-976d-4a7f-b50d-0db32d54f812	f8944d77-df87-4a33-8135-9532d0c0d046	3	47.13	2026-07-13 03:00:00	42b17c54-797d-4c52-8a63-ff01dac516c4	f	\N	2026-06-22 10:42:26.04	2026-06-22 10:42:26.068
8d9788ce-92c0-4b8a-9058-0d3e8aa4c69b	f8944d77-df87-4a33-8135-9532d0c0d046	4	47.13	2026-08-13 03:00:00	85dd5a9b-568d-42d2-8fde-4e73ef42b1e9	f	\N	2026-06-22 10:42:26.044	2026-06-22 10:42:26.075
99488d25-5822-448c-b5a9-8b0aa49209eb	8e427b78-a731-496c-a296-d1c18018b7c0	1	34.86	2026-05-13 03:00:00	b813d810-85a1-417e-b7d5-92aeb65d0525	t	2026-06-22 10:42:26.18	2026-06-22 10:42:26.138	2026-06-22 10:42:26.181
d53bcbd4-edf4-4b45-81ce-4d75b9fde04a	8e427b78-a731-496c-a296-d1c18018b7c0	2	34.86	2026-06-13 03:00:00	ff223ae7-d5ce-4a2c-9395-68f67ae7a4b5	f	\N	2026-06-22 10:42:26.142	2026-06-22 10:42:26.188
a7fe5a40-b307-46a4-95ee-dee5de48d2dd	8e427b78-a731-496c-a296-d1c18018b7c0	3	34.86	2026-07-13 03:00:00	42b17c54-797d-4c52-8a63-ff01dac516c4	f	\N	2026-06-22 10:42:26.147	2026-06-22 10:42:26.194
0b6fd1d8-aa63-4f17-94e6-01edfe7fc72f	8e427b78-a731-496c-a296-d1c18018b7c0	4	34.86	2026-08-13 03:00:00	85dd5a9b-568d-42d2-8fde-4e73ef42b1e9	f	\N	2026-06-22 10:42:26.152	2026-06-22 10:42:26.2
14d29105-b5cc-4ae3-8181-b40dae014cc5	8e427b78-a731-496c-a296-d1c18018b7c0	5	34.86	2026-09-13 03:00:00	c52b943c-4180-4af1-bc15-2c53561f63aa	f	\N	2026-06-22 10:42:26.157	2026-06-22 10:42:26.207
4f5131e9-6428-4555-a1da-58ca252fa498	8e427b78-a731-496c-a296-d1c18018b7c0	6	34.86	2026-10-13 03:00:00	9714141d-2839-410c-a1c8-54e4606d58c7	f	\N	2026-06-22 10:42:26.162	2026-06-22 10:42:26.213
9511d93f-004a-4ac1-a396-1e5e819cc461	8e427b78-a731-496c-a296-d1c18018b7c0	7	34.86	2026-11-13 03:00:00	76c9b607-82bf-45f2-9cf1-49b1f25763cd	f	\N	2026-06-22 10:42:26.166	2026-06-22 10:42:26.219
d23cb43a-ca22-47f2-9502-70c1036611c1	8e427b78-a731-496c-a296-d1c18018b7c0	8	34.86	2026-12-13 03:00:00	2e60060e-5fbf-4a9c-b3b8-411e458bd62e	f	\N	2026-06-22 10:42:26.171	2026-06-22 10:42:26.225
\.


--
-- Data for Name: session; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.session (id, "expiresAt", token, "createdAt", "updatedAt", "ipAddress", "userAgent", "userId") FROM stdin;
n8rdK0qBgoflZca0RheprBEVB9Mow6ty	2026-06-26 15:38:36.368	M6vAe26HcyjQlul2hz3givJzJHKXDYDF	2026-06-14 00:05:53.8	2026-06-19 15:38:36.368	192.168.0.2	Mozilla/5.0 (X11; Linux x86_64; rv:151.0) Gecko/20100101 Firefox/151.0	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5
mVEYB8C0yVdQweK8phEPYJ2bXecTG2cr	2026-06-26 16:35:22.781	dMbJQ7hXkVEcFid3xjfQEJpG0YvESzC0	2026-06-14 00:25:51.647	2026-06-19 16:35:22.781	100.67.127.87	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.5 Mobile/15E148 Safari/604.1	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5
RO6XvZyngCWc4wUany8G5ojK679v1FT0	2026-06-20 23:43:00.036	IQgcUlhV5BiDYqCzNHS6Canen2uJ6vWb	2026-06-13 23:43:00.042	2026-06-13 23:43:00.043	100.67.127.87	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.5 Mobile/15E148 Safari/604.1	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5
NGCyRi9u0oiZyIXplsKLNzXnwxoEbj0L	2026-06-20 23:43:05.364	wGsmUTLQgq7lVvoQahuXSv2iYlxfcH0N	2026-06-13 23:43:05.364	2026-06-13 23:43:05.364	100.67.127.87	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.5 Mobile/15E148 Safari/604.1	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5
IMbEJN9lqL4jvRMz6fuwL9EMA2rXTUhp	2026-06-20 23:43:55.535	fcpIS3FIqF7e0ag4HglElLW5rhiCIAt6	2026-06-13 23:43:55.536	2026-06-13 23:43:55.536	100.67.127.87	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.5 Mobile/15E148 Safari/604.1	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5
4VZBU44e6m60fOIWVhPJgQmAK30eB1sw	2026-06-20 23:44:40.012	xaSt4l76o0TFwgmeJYY16SbJ3TYFZXFk	2026-06-13 23:44:40.012	2026-06-13 23:44:40.012	100.67.127.87	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.5 Mobile/15E148 Safari/604.1	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5
5OfEzennTgpcBBh8ex4cmc9rHAE9G4YN	2026-06-20 23:46:49.819	FUzoVtINBjitnYICjcmuNqAP2fJrrX96	2026-06-13 23:46:49.82	2026-06-13 23:46:49.82	192.168.0.2	Mozilla/5.0 (X11; Linux x86_64; rv:151.0) Gecko/20100101 Firefox/151.0	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5
IFN7uIRSoVFEsyk4O0dZ07UMFacBzZPB	2026-06-20 23:46:52.041	OhOeLwFO2yuH2Fn9HrFVi6uvRwmpdvtJ	2026-06-13 23:46:52.042	2026-06-13 23:46:52.042	192.168.0.2	Mozilla/5.0 (X11; Linux x86_64; rv:151.0) Gecko/20100101 Firefox/151.0	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5
0YMueC4yEw5N64AXgyWf6NIgSiJNTksO	2026-06-20 23:49:22.924	ZQbpIYeNkUHysRPlob67BocYpOqYHaSK	2026-06-13 23:49:22.928	2026-06-13 23:49:22.928	192.168.0.2	Mozilla/5.0 (X11; Linux x86_64; rv:151.0) Gecko/20100101 Firefox/151.0	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5
k58Lzy9hrfhgmCRunIOQb4umerbfTdWc	2026-06-20 23:50:17.191	gmquZEpjKNMNZOygnTmzLEglx8m7uPiX	2026-06-13 23:50:17.192	2026-06-13 23:50:17.192	192.168.0.2	Mozilla/5.0 (X11; Linux x86_64; rv:151.0) Gecko/20100101 Firefox/151.0	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5
arcq89hvAbLAdhZbeV70YCsx46cpFDKq	2026-06-20 23:50:38.537	TD46jV9hSBJEhGmn5Tgl8LQstUaTcI1E	2026-06-13 23:50:38.537	2026-06-13 23:50:38.537	192.168.0.2	Mozilla/5.0 (X11; Linux x86_64; rv:151.0) Gecko/20100101 Firefox/151.0	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5
lVb3Nxk7PCGVVYbAhpI14LfIeR7F9aRA	2026-06-20 23:52:45.767	0Kmlxnh7bwlBi328QikLf94p22eS6xEG	2026-06-13 23:52:45.767	2026-06-13 23:52:45.767	127.0.0.1	curl/7.81.0	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5
jS32X2TmsAcxsqAfeZcGHbJ1IMzUC9BU	2026-06-20 23:57:38.482	iJqIWemiMocy0MWGDgLjdH3fsyRtvpHM	2026-06-13 23:57:38.488	2026-06-13 23:57:38.488	127.0.0.1	curl/7.81.0	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5
3ORzYFPAN3niyL9oiY270UCaS59oeuMC	2026-06-25 19:48:25.751	oaPJHkGlLQvr4DYxZ3lN2Mzzc4R64wgP	2026-06-18 19:31:38.289	2026-06-18 19:48:25.751	192.168.0.33	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Cursor/3.7.27 Chrome/142.0.7444.265 Electron/39.8.1 Safari/537.36	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5
GCT6jtRZwxu4KZLVK3LmNoPkYSJfiPvb	2026-06-25 19:58:20.904	MhYwwSAqfrxKJRsowHw93h3TXeYS4AH5	2026-06-18 19:58:20.905	2026-06-18 19:58:20.905	192.168.0.82	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.5 Mobile/15E148 Safari/604.1	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5
LSl6TeihwrfilQlLRNeCpoUhLofZpmZK	2026-06-25 20:05:33.052	pMSkBx4M7NKueUH37kVIKNgb1rXoM9aN	2026-06-18 19:31:06.671	2026-06-18 20:05:33.052	127.0.0.1	Mozilla/5.0 (X11; Linux x86_64; rv:151.0) Gecko/20100101 Firefox/151.0	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5
Pj3Jnp6gZdVIKE1ij3BG4QtEzgK4goEb	2026-06-27 23:19:23.16	mDJ3lYXCTEjqvnMAC6Bx6wM1wmsVvJ8F	2026-06-20 23:19:23.161	2026-06-20 23:19:23.161	127.0.0.1	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Cursor/3.7.27 Chrome/142.0.7444.265 Electron/39.8.1 Safari/537.36	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5
Us5SHa26qOeQSK8J1amxTtmOIxlXc5eF	2026-06-27 19:38:06.974	kOaMAZ0o0RmjijA3CbdEkcvzbcpOLC4I	2026-06-20 13:15:23.574	2026-06-20 19:38:06.974	127.0.0.1	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5
1VvwmrJAj5sBhtCPAyeVLkFJsa89dsQM	2026-06-26 18:14:53.019	UyqbyuXogCe94UOVITwSe4kKC61vIpjY	2026-06-19 17:26:51.471	2026-06-19 18:14:53.019	127.0.0.1	Mozilla/5.0 (X11; Linux x86_64; rv:151.0) Gecko/20100101 Firefox/151.0	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5
qm0YuCwnLaBqRmrxzfUvGjU3NnK8UVSF	2026-06-26 14:58:26.612	W43YusoVpOK7JfE35w5ENnj8M7xYKCfa	2026-06-13 21:13:56.506	2026-06-19 14:58:26.612	0000:0000:0000:0000:0000:0000:0000:0000	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Cursor/3.7.27 Chrome/142.0.7444.265 Electron/39.8.1 Safari/537.36	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5
fCZQl7upcEXAn5kPq4dK8OQyySTsjYHa	2026-06-24 19:54:48.501	NwAYzhVm4UQW1N6wECZ3cBdkBcXPJIl3	2026-06-16 20:16:26.219	2026-06-17 19:54:48.501	127.0.0.1	Mozilla/5.0 (X11; Linux x86_64; rv:151.0) Gecko/20100101 Firefox/151.0	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5
ZYc3wl22oh42HlEnIih8Rkrv4bi0txln	2026-06-26 18:14:58.635	ocXOhDmzZmrgIFMmefkkA4EADM19y2q3	2026-06-19 15:41:31.855	2026-06-19 18:14:58.635	127.0.0.1	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5
9KurlkFtCxVRcVpDnnnkFKJRZD0pGshH	2026-06-26 16:35:26.35	oegeUgB7V66gLECIxOhF0hBnjRXJQjIo	2026-06-18 15:25:38.187	2026-06-19 16:35:26.35	192.168.0.82	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.5 Mobile/15E148 Safari/604.1	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5
kpwvMJ0e70Q4h0oJeoIYUmNQSQMljrBF	2026-06-26 18:19:55.711	zi8nMyXuk3n4eHBSHmdwaZywbGvJUKjf	2026-06-19 18:19:55.712	2026-06-19 18:19:55.712	127.0.0.1	Mozilla/5.0 (X11; Linux x86_64; rv:151.0) Gecko/20100101 Firefox/151.0	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5
fNBElrjP3eZobWfQ64qqMpMs84wCQo2p	2026-06-28 00:33:13.663	Crsg5htJqoQcBSdTP4PILluk1WXX2geq	2026-06-20 23:21:32.904	2026-06-21 00:33:13.663	127.0.0.1	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Cursor/3.7.27 Chrome/142.0.7444.265 Electron/39.8.1 Safari/537.36	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5
MCegZFVeWgeMnpySAzvbBnQFcvjV4VZ1	2026-06-29 00:43:41.904	8J71cbgIdmT9LMWrHCXBf1b5cAG8UQII	2026-06-21 03:01:00.554	2026-06-22 00:43:41.904	127.0.0.1	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Cursor/3.7.27 Chrome/142.0.7444.265 Electron/39.8.1 Safari/537.36	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5
6j0heDZYdkuLCObYqiZVrwQgTmLoGfi8	2026-06-27 15:52:52.888	jj62fuFro7l8pT9aPelfRD0BkQCxuyo9	2026-06-20 13:45:17.982	2026-06-20 15:52:52.888	192.168.0.2	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5
2mM1ruI4TLunR8Wd0xML4bkW2Uupmfof	2026-06-28 07:17:19.492	m9UhmxQNHtL1Q18vwwD9rdTxjnp9j7ad	2026-06-21 02:09:35.648	2026-06-21 07:17:19.492		Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.5 Mobile/15E148 Safari/604.1	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5
5eoFuznxyeuSiEg8hzHiPlq5KnKGQ4b1	2026-06-27 23:06:09.791	H3UONEckc4I2dKfpJD7I8J3Q6KYM3qXn	2026-06-20 17:30:08.114	2026-06-20 23:06:09.791	127.0.0.1	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Cursor/3.7.27 Chrome/142.0.7444.265 Electron/39.8.1 Safari/537.36	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5
hLfCfRWclr7H9AcEp2orjcxZ16tT1Hh3	2026-06-29 02:37:49.526	cBEE9icdw8yxX7g3QtYjHTzmtbkHHedT	2026-06-21 02:05:30.962	2026-06-22 02:37:49.526		Mozilla/5.0 (X11; Linux x86_64; rv:151.0) Gecko/20100101 Firefox/151.0	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5
hiSKb41om8tW4cvzdhtSp1eAcSsbqWGX	2026-06-29 10:38:17.088	EHovCh6VnrTBUR5I1vvNFxflX0WT3SY8	2026-06-22 02:38:31.279	2026-06-22 10:38:17.088	127.0.0.1	Mozilla/5.0 (X11; Linux x86_64; rv:151.0) Gecko/20100101 Firefox/151.0	yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5
\.


--
-- Data for Name: user; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."user" (id, name, email, "emailVerified", image, "createdAt", "updatedAt", "financialPeriodStartDay") FROM stdin;
cPb393QxJPWXEolplk764qQhiODk2SeL	Maria Eduarda	ferreirabatistam34@gmail.com	f	\N	2026-06-20 13:44:20.286	2026-06-20 13:44:20.286	1
yMU7jh7qS3J8lG59AQBkgrY8SUfYPOy5	Leandro Félix	eu@leandrofelix.dev.br	f	/uploads/1781384581523-778370697-IMG_1455.jpg	2026-06-13 20:57:40.559	2026-06-20 17:28:44.437	12
\.


--
-- Data for Name: verification; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.verification (id, identifier, value, "expiresAt", "createdAt", "updatedAt") FROM stdin;
\.


--
-- Name: fatura_cartao CardInvoice_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fatura_cartao
    ADD CONSTRAINT "CardInvoice_pkey" PRIMARY KEY (id);


--
-- Name: cartao Card_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cartao
    ADD CONSTRAINT "Card_pkey" PRIMARY KEY (id);


--
-- Name: categoria Category_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.categoria
    ADD CONSTRAINT "Category_pkey" PRIMARY KEY (id);


--
-- Name: divida Debt_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.divida
    ADD CONSTRAINT "Debt_pkey" PRIMARY KEY (id);


--
-- Name: pagamento_despesa_fixa FixedExpensePayment_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pagamento_despesa_fixa
    ADD CONSTRAINT "FixedExpensePayment_pkey" PRIMARY KEY (id);


--
-- Name: despesa_fixa FixedExpense_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.despesa_fixa
    ADD CONSTRAINT "FixedExpense_pkey" PRIMARY KEY (id);


--
-- Name: entrada Income_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.entrada
    ADD CONSTRAINT "Income_pkey" PRIMARY KEY (id);


--
-- Name: pagamento_parcela InstallmentPayment_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pagamento_parcela
    ADD CONSTRAINT "InstallmentPayment_pkey" PRIMARY KEY (id);


--
-- Name: compra_parcelada Installment_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.compra_parcelada
    ADD CONSTRAINT "Installment_pkey" PRIMARY KEY (id);


--
-- Name: movimentacao Transaction_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.movimentacao
    ADD CONSTRAINT "Transaction_pkey" PRIMARY KEY (id);


--
-- Name: _prisma_migrations _prisma_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public._prisma_migrations
    ADD CONSTRAINT _prisma_migrations_pkey PRIMARY KEY (id);


--
-- Name: account account_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.account
    ADD CONSTRAINT account_pkey PRIMARY KEY (id);


--
-- Name: pagamento_divida pagamento_divida_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pagamento_divida
    ADD CONSTRAINT pagamento_divida_pkey PRIMARY KEY (id);


--
-- Name: parcela parcela_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.parcela
    ADD CONSTRAINT parcela_pkey PRIMARY KEY (id);


--
-- Name: session session_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.session
    ADD CONSTRAINT session_pkey PRIMARY KEY (id);


--
-- Name: user user_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."user"
    ADD CONSTRAINT user_pkey PRIMARY KEY (id);


--
-- Name: verification verification_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.verification
    ADD CONSTRAINT verification_pkey PRIMARY KEY (id);


--
-- Name: CardInvoice_cardId_month_year_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "CardInvoice_cardId_month_year_key" ON public.fatura_cartao USING btree (cartao_id, mes, ano);


--
-- Name: CardInvoice_userId_month_year_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "CardInvoice_userId_month_year_idx" ON public.fatura_cartao USING btree (usuario_id, mes, ano);


--
-- Name: Card_userId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Card_userId_idx" ON public.cartao USING btree (usuario_id);


--
-- Name: Category_userId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Category_userId_idx" ON public.categoria USING btree (usuario_id);


--
-- Name: Category_userId_name_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Category_userId_name_key" ON public.categoria USING btree (usuario_id, nome);


--
-- Name: Debt_userId_date_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Debt_userId_date_idx" ON public.divida USING btree (usuario_id, data);


--
-- Name: FixedExpensePayment_fixedExpenseId_month_year_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "FixedExpensePayment_fixedExpenseId_month_year_key" ON public.pagamento_despesa_fixa USING btree (despesa_fixa_id, mes, ano);


--
-- Name: FixedExpensePayment_month_year_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "FixedExpensePayment_month_year_idx" ON public.pagamento_despesa_fixa USING btree (mes, ano);


--
-- Name: FixedExpense_userId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "FixedExpense_userId_idx" ON public.despesa_fixa USING btree (usuario_id);


--
-- Name: Income_userId_date_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Income_userId_date_idx" ON public.entrada USING btree (usuario_id, data);


--
-- Name: InstallmentPayment_installmentId_installmentNumber_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "InstallmentPayment_installmentId_installmentNumber_key" ON public.pagamento_parcela USING btree (compra_parcelada_id, numero_parcela);


--
-- Name: Installment_userId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Installment_userId_idx" ON public.compra_parcelada USING btree (usuario_id);


--
-- Name: Transaction_userId_date_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Transaction_userId_date_idx" ON public.movimentacao USING btree (usuario_id, data);


--
-- Name: account_userId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "account_userId_idx" ON public.account USING btree ("userId");


--
-- Name: pagamento_divida_divida_id_mes_ano_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX pagamento_divida_divida_id_mes_ano_key ON public.pagamento_divida USING btree (divida_id, mes, ano);


--
-- Name: pagamento_divida_mes_ano_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX pagamento_divida_mes_ano_idx ON public.pagamento_divida USING btree (mes, ano);


--
-- Name: parcela_installmentId_numero_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "parcela_installmentId_numero_key" ON public.parcela USING btree (compra_parcelada_id, numero);


--
-- Name: session_token_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX session_token_key ON public.session USING btree (token);


--
-- Name: session_userId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "session_userId_idx" ON public.session USING btree ("userId");


--
-- Name: user_email_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX user_email_key ON public."user" USING btree (email);


--
-- Name: verification_identifier_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX verification_identifier_idx ON public.verification USING btree (identifier);


--
-- Name: fatura_cartao CardInvoice_cardId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fatura_cartao
    ADD CONSTRAINT "CardInvoice_cardId_fkey" FOREIGN KEY (cartao_id) REFERENCES public.cartao(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: fatura_cartao CardInvoice_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fatura_cartao
    ADD CONSTRAINT "CardInvoice_userId_fkey" FOREIGN KEY (usuario_id) REFERENCES public."user"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: cartao Card_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cartao
    ADD CONSTRAINT "Card_userId_fkey" FOREIGN KEY (usuario_id) REFERENCES public."user"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: categoria Category_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.categoria
    ADD CONSTRAINT "Category_userId_fkey" FOREIGN KEY (usuario_id) REFERENCES public."user"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: divida Debt_categoryId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.divida
    ADD CONSTRAINT "Debt_categoryId_fkey" FOREIGN KEY (categoria_id) REFERENCES public.categoria(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: divida Debt_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.divida
    ADD CONSTRAINT "Debt_userId_fkey" FOREIGN KEY (usuario_id) REFERENCES public."user"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: pagamento_despesa_fixa FixedExpensePayment_fixedExpenseId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pagamento_despesa_fixa
    ADD CONSTRAINT "FixedExpensePayment_fixedExpenseId_fkey" FOREIGN KEY (despesa_fixa_id) REFERENCES public.despesa_fixa(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: despesa_fixa FixedExpense_categoryId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.despesa_fixa
    ADD CONSTRAINT "FixedExpense_categoryId_fkey" FOREIGN KEY (categoria_id) REFERENCES public.categoria(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: despesa_fixa FixedExpense_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.despesa_fixa
    ADD CONSTRAINT "FixedExpense_userId_fkey" FOREIGN KEY (usuario_id) REFERENCES public."user"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: entrada Income_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.entrada
    ADD CONSTRAINT "Income_userId_fkey" FOREIGN KEY (usuario_id) REFERENCES public."user"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: pagamento_parcela InstallmentPayment_installmentId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pagamento_parcela
    ADD CONSTRAINT "InstallmentPayment_installmentId_fkey" FOREIGN KEY (compra_parcelada_id) REFERENCES public.compra_parcelada(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: compra_parcelada Installment_cardId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.compra_parcelada
    ADD CONSTRAINT "Installment_cardId_fkey" FOREIGN KEY (cartao_id) REFERENCES public.cartao(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: compra_parcelada Installment_categoryId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.compra_parcelada
    ADD CONSTRAINT "Installment_categoryId_fkey" FOREIGN KEY (categoria_id) REFERENCES public.categoria(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: compra_parcelada Installment_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.compra_parcelada
    ADD CONSTRAINT "Installment_userId_fkey" FOREIGN KEY (usuario_id) REFERENCES public."user"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: movimentacao Transaction_cardId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.movimentacao
    ADD CONSTRAINT "Transaction_cardId_fkey" FOREIGN KEY (cartao_id) REFERENCES public.cartao(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: movimentacao Transaction_categoryId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.movimentacao
    ADD CONSTRAINT "Transaction_categoryId_fkey" FOREIGN KEY (categoria_id) REFERENCES public.categoria(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: movimentacao Transaction_installmentId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.movimentacao
    ADD CONSTRAINT "Transaction_installmentId_fkey" FOREIGN KEY (compra_parcelada_id) REFERENCES public.compra_parcelada(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: movimentacao Transaction_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.movimentacao
    ADD CONSTRAINT "Transaction_userId_fkey" FOREIGN KEY (usuario_id) REFERENCES public."user"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: account account_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.account
    ADD CONSTRAINT "account_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."user"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: pagamento_divida pagamento_divida_divida_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pagamento_divida
    ADD CONSTRAINT pagamento_divida_divida_id_fkey FOREIGN KEY (divida_id) REFERENCES public.divida(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: parcela parcela_cardInvoiceId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.parcela
    ADD CONSTRAINT "parcela_cardInvoiceId_fkey" FOREIGN KEY (fatura_cartao_id) REFERENCES public.fatura_cartao(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: parcela parcela_installmentId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.parcela
    ADD CONSTRAINT "parcela_installmentId_fkey" FOREIGN KEY (compra_parcelada_id) REFERENCES public.compra_parcelada(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: session session_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.session
    ADD CONSTRAINT "session_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."user"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict jVPwXcc73z5IJFt0NTCwAeMgV3M0JechS4zmBilhbZUjV4P8EPDHdhKpTClxTqL

