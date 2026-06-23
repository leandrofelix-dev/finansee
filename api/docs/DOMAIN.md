# Domínio

Glossário das entidades do sistema. Schema Prisma: [../prisma/schema.prisma](../prisma/schema.prisma).

Tipos compartilhados da API: [`../../packages/shared-types/src/api-schemas.ts`](../../packages/shared-types/src/api-schemas.ts).

## Glossário PT-BR — modelos

| PT-BR | Modelo Prisma | Tabela (`@@map`) | Descrição |
|-------|---------------|------------------|-----------|
| **Usuário** | `Usuario` | `user` | Dono de todos os recursos financeiros |
| **Categoria** | `Categoria` | `categoria` | Classificação de gasto/receita |
| **Cartão** | `Cartao` | `cartao` | Cartão de crédito com fechamento e limite |
| **Fatura do cartão** | `FaturaCartao` | `fatura_cartao` | Fatura mensal de um cartão |
| **Entrada** | `Entrada` | `entrada` | Entrada de dinheiro (isolada ou recorrente) |
| **Despesa fixa** | `DespesaFixa` | `despesa_fixa` | Despesa recorrente com pagamentos mensais |
| **Pagamento de despesa fixa** | `PagamentoDespesaFixa` | `pagamento_despesa_fixa` | Registro de pagamento por mês/ano |
| **Compra parcelada** | `CompraParcelada` | `compra_parcelada` | Compra dividida em N parcelas |
| **Pagamento de parcela** | `PagamentoParcela` | `pagamento_parcela` | Pagamento manual de parcela em dinheiro |
| **Parcela** | `Parcela` | `parcela` | Parcela persistida com valor e fatura |
| **Movimentação** | `Movimentacao` | `movimentacao` | Movimentação avulsa (`ENTRADA` / `SAIDA`) |
| **Dívida** | `Divida` | `divida` | Dívida avulsa ou recorrente |
| **Sessão** | `Session` | `session` | Sessão better-auth |
| **Conta OAuth** | `Account` | `account` | Provedor/credencial better-auth |
| **Verificação** | `Verification` | `verification` | Token de verificação better-auth |

### Enums

| PT-BR | Enum Prisma | Valores |
|-------|-------------|---------|
| Status da fatura | `StatusFatura` | `ABERTA`, `FECHADA`, `PAGA` |
| Forma de pagamento | `FormaPagamento` | `DINHEIRO`, `CARTAO` |
| Tipo de recorrência | `TipoRecorrencia` | `NENHUMA`, `SEMANAL`, `QUINZENAL`, `MENSAL`, `ANUAL` |
| Tipo de movimentação | `TipoMovimentacao` | `ENTRADA`, `SAIDA` |

## Glossário PT-BR — campos por modelo

### Usuario (`user`)

| Campo API/Prisma | Tipo | Descrição |
|------------------|------|-----------|
| `id` | UUID | Identificador |
| `name` | string | Nome exibido |
| `email` | string | E-mail único |
| `emailVerified` | boolean | E-mail verificado |
| `image` | string? | URL do avatar |
| `financialPeriodStartDay` | int | Dia de início do período financeiro (1–31) |
| `createdAt` | DateTime | Criação |
| `updatedAt` | DateTime | Última atualização |

### Categoria (`categoria`)

| Campo API/Prisma | Tipo | Descrição |
|------------------|------|-----------|
| `id` | UUID | Identificador |
| `nome` | string | Nome da categoria |
| `cor` | string | Cor hex (`#RRGGBB`) |
| `icone` | string | Identificador do ícone |
| `percentualAlocacao` | float? | Percentual da renda mensal alocada |
| `limiteMaximo` | float? | Teto fixo em R$ (prioridade sobre percentual) |
| `usuarioId` | UUID | Dono do registro |
| `criadoEm` | DateTime | Criação |
| `atualizadoEm` | DateTime | Última atualização |

### Cartao (`cartao`)

| Campo API/Prisma | Tipo | Descrição |
|------------------|------|-----------|
| `id` | UUID | Identificador |
| `nome` | string | Nome do cartão |
| `limite` | float | Limite de crédito |
| `diaFechamento` | int | Dia de fechamento da fatura |
| `diaVencimento` | int | Dia de vencimento da fatura |
| `cor` | string | Cor hex |
| `usuarioId` | UUID | Dono do registro |
| `criadoEm` | DateTime | Criação |
| `atualizadoEm` | DateTime | Última atualização |

### FaturaCartao (`fatura_cartao`)

| Campo API/Prisma | Tipo | Descrição |
|------------------|------|-----------|
| `id` | UUID | Identificador |
| `cartaoId` | UUID | Cartão da fatura |
| `usuarioId` | UUID | Dono do registro |
| `mes` | int | Mês (1–12) |
| `ano` | int | Ano |
| `valorReal` | float | Valor informado pelo usuário |
| `valorEsperado` | float? | Soma calculada das parcelas do cartão |
| `valorRealManual` | boolean | `valorReal` foi editado manualmente |
| `valorEsperadoAtualizadoEm` | DateTime? | Último recálculo de `valorEsperado` |
| `status` | StatusFatura | `ABERTA` \| `FECHADA` \| `PAGA` |
| `criadoEm` | DateTime | Criação |
| `atualizadoEm` | DateTime | Última atualização |

Unique: `(cartaoId, mes, ano)`.

### Entrada (`entrada`)

| Campo API/Prisma | Tipo | Descrição |
|------------------|------|-----------|
| `id` | UUID | Identificador |
| `descricao` | string | Descrição |
| `observacoes` | string? | Observações |
| `valor` | float | Valor em R$ |
| `recorrente` | boolean | Se repete |
| `tipoRecorrencia` | TipoRecorrencia | Periodicidade |
| `diaRecorrencia` | int? | Dia da recorrência |
| `mesRecorrencia` | int? | Mês da recorrência (anual) |
| `data` | DateTime | Data de início |
| `dataFim` | DateTime? | Data final da recorrência |
| `quantidadeRecorrencias` | int? | Limite de ocorrências |
| `usuarioId` | UUID | Dono do registro |
| `criadoEm` | DateTime | Criação |
| `atualizadoEm` | DateTime | Última atualização |

Na API, `recurrenceLabel` é derivado (somente leitura).

### DespesaFixa (`despesa_fixa`)

| Campo API/Prisma | Tipo | Descrição |
|------------------|------|-----------|
| `id` | UUID | Identificador |
| `descricao` | string | Descrição |
| `valor` | float | Valor base |
| `margemVariacao` | float | Margem percentual sobre o valor |
| `diaVencimento` | int | Dia de vencimento |
| `tipoRecorrencia` | TipoRecorrencia | Periodicidade (default `MENSAL`) |
| `diaRecorrencia` | int? | Dia da recorrência |
| `mesRecorrencia` | int? | Mês da recorrência |
| `categoriaId` | UUID | Categoria |
| `dataInicio` | DateTime | Início da despesa |
| `dataFim` | DateTime? | Fim da despesa |
| `ativo` | boolean | Se está ativa |
| `reservaEmergencia` | boolean | Marca reserva de emergência |
| `usuarioId` | UUID | Dono do registro |
| `criadoEm` | DateTime | Criação |
| `atualizadoEm` | DateTime | Última atualização |

### PagamentoDespesaFixa (`pagamento_despesa_fixa`)

| Campo API/Prisma | Tipo | Descrição |
|------------------|------|-----------|
| `id` | UUID | Identificador |
| `despesaFixaId` | UUID | Despesa fixa |
| `mes` | int | Mês (1–12) |
| `ano` | int | Ano |
| `pago` | boolean | Pago no período |
| `pagoEm` | DateTime? | Data do pagamento |
| `criadoEm` | DateTime | Criação |
| `atualizadoEm` | DateTime | Última atualização |

### Divida (`divida`)

| Campo API/Prisma | Tipo | Descrição |
|------------------|------|-----------|
| `id` | UUID | Identificador |
| `descricao` | string | Descrição |
| `valor` | float | Valor |
| `recorrente` | boolean | Se repete |
| `data` | DateTime | Data de referência |
| `diaVencimento` | int? | Dia de vencimento |
| `categoriaId` | UUID? | Categoria opcional |
| `dataFim` | DateTime? | Fim da recorrência |
| `pago` | boolean | Quitada |
| `usuarioId` | UUID | Dono do registro |
| `criadoEm` | DateTime | Criação |
| `atualizadoEm` | DateTime | Última atualização |

### CompraParcelada (`compra_parcelada`)

| Campo API/Prisma | Tipo | Descrição |
|------------------|------|-----------|
| `id` | UUID | Identificador |
| `descricao` | string | Descrição |
| `valorTotal` | float | Valor total da compra |
| `quantidadeParcelas` | int | Número de parcelas |
| `parcelaInicial` | int | Número da parcela atual no cadastro (default 1); parcelas anteriores existem no agregado mas não entram na projeção futura |
| `valorParcela` | float | Valor de cada parcela |
| `dataInicio` | DateTime | Âncora de cobrança da parcela atual (`parcelaInicial`); na UI o usuário informa a data da compra e o sistema deriva este campo |
| `formaPagamento` | FormaPagamento | `DINHEIRO` \| `CARTAO` |
| `descricaoFormaPagamento` | string? | Detalhe da forma de pagamento |
| `cartaoId` | UUID? | Cartão (quando `CARTAO`) |
| `categoriaId` | UUID | Categoria |
| `usuarioId` | UUID | Dono do registro |
| `criadoEm` | DateTime | Criação |
| `atualizadoEm` | DateTime | Última atualização |
| `parcelas` | Parcela[] | Parcelas apresentadas na API (agregado) |

### PagamentoParcela (`pagamento_parcela`)

| Campo API/Prisma | Tipo | Descrição |
|------------------|------|-----------|
| `id` | UUID | Identificador |
| `compraParceladaId` | UUID | Compra parcelada |
| `numeroParcela` | int | Número da parcela |
| `pago` | boolean | Parcela paga (dinheiro) |
| `pagoEm` | DateTime? | Data do pagamento |
| `criadoEm` | DateTime | Criação |
| `atualizadoEm` | DateTime | Última atualização |

### Parcela (`parcela`)

| Campo API/Prisma | Tipo | Descrição |
|------------------|------|-----------|
| `id` | UUID | Identificador (persistido) |
| `compraParceladaId` | UUID | Compra parcelada |
| `numero` | int | Número da parcela |
| `valor` | Decimal(15,2) | Valor da parcela |
| `dataCobranca` | DateTime | Data de cobrança |
| `faturaCartaoId` | UUID? | Fatura do cartão (quando `CARTAO`) |
| `pago` | boolean | Parcela paga |
| `pagoEm` | DateTime? | Data do pagamento |
| `criadoEm` | DateTime | Criação |
| `atualizadoEm` | DateTime | Última atualização |

Na resposta de `CompraParcelada`, cada item de `parcelas[]` expõe: `numero`, `mes`, `ano`, `pago`, `faturaCartaoId`.

### Movimentacao (`movimentacao`)

| Campo API/Prisma | Tipo | Descrição |
|------------------|------|-----------|
| `id` | UUID | Identificador |
| `descricao` | string | Descrição |
| `valor` | float | Valor |
| `data` | DateTime | Data da movimentação |
| `tipo` | TipoMovimentacao | `ENTRADA` \| `SAIDA` |
| `categoriaId` | UUID? | Categoria |
| `cartaoId` | UUID? | Cartão |
| `compraParceladaId` | UUID? | Compra parcelada vinculada |
| `usuarioId` | UUID | Dono do registro |
| `criadoEm` | DateTime | Criação |
| `atualizadoEm` | DateTime | Última atualização |

## Compra parcelada e parcelas

- **CompraParcelada**: valor total, quantidade de parcelas, data inicial, cartão ou dinheiro (`FormaPagamento`: `DINHEIRO` | `CARTAO`).
- **Parcela**: tabela `parcela` com `numero`, `valor`, `dataCobranca`, `faturaCartaoId`, `pago`, `pagoEm`.
- **PagamentoParcela**: pagamentos manuais de parcelas `DINHEIRO` (`numeroParcela`, `pago`, `pagoEm`).
- Na resposta da API, `parcelas[]` inclui `numero`, `mes`, `ano`, `pago` e `faturaCartaoId` quando a cobrança cai na fatura de um cartão.

### Fluxo de sync (RN-092 – RN-099)

1. `POST`/`PUT` em `CompraParcelada` com `formaPagamento === CARTAO` dispara `syncParcelasForInstallment`.
2. `buildParcelaRows` calcula `dataCobranca` mensal (`chargeDateForInstallmentNumber`) e `(mes, ano)` da fatura (`invoiceMonthYearForChargeDate` + `diaFechamento`).
3. `recalculateInvoicesForMonths` faz upsert de `FaturaCartao` por `(cartaoId, mes, ano)` e atualiza `valorEsperado`.
4. Cada `Parcela` é upsertada com `faturaCartaoId` do período correspondente.
5. Alteração de `diaFechamento` no cartão re-sincroniza todas as compras do cartão e recalcula faturas afetadas.

Exemplo (fechamento 5): compra 28/01 em 3× → parcelas nas faturas de fev/mar/abr do mesmo ano.

## Agregados computados

| Agregado | Descrição |
|----------|-----------|
| FinancialSnapshot | Resumo do mês: saldo, gasto diário saudável, alocações |
| CalendarMonth | Itens por dia do calendário |
| Projection | Simulação de saldo até uma data futura |
| MonthlyCashflow | Série histórica receita vs despesa |

## Ver também

- [BUSINESS-RULES.md](./BUSINESS-RULES.md) — fórmulas e validações
- [API-CONTRACTS.md](./API-CONTRACTS.md) — endpoints e OpenAPI
- Código: [../src/domain/](../src/domain/)
- Migração segura: [../scripts/migrate-safe.sh](../scripts/migrate-safe.sh)
