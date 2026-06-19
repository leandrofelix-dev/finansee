# Documentação da API — Índice

Este diretório documenta a API de finanças pessoais para **humanos e LLMs**. Leia os arquivos nesta ordem ao entrar no projeto.

## Arquivos

| Arquivo | Conteúdo |
|---------|----------|
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Camadas (HTTP → Application → Domain → Infrastructure), fluxo de request |
| [DOMAIN.md](./DOMAIN.md) | Entidades, enums, glossário do domínio financeiro |
| [BUSINESS-RULES.md](./BUSINESS-RULES.md) | Regras de negócio numeradas (RN-001, RN-002, …) — **fonte da verdade** |
| [HATEOAS.md](./HATEOAS.md) | Formato de resposta, relações `_links`, `_actions` condicionais |
| [API-CONTRACTS.md](./API-CONTRACTS.md) | Exemplos request/response por endpoint |

## Princípios

1. **Regras só na API** — cálculos de saldo, projeções, calendário, recorrências, alocação por categoria.
2. **HATEOAS** — o frontend renderiza botões/formulários apenas para `_actions` presentes no payload.
3. **Multi-tenant por usuário** — todo recurso pertence a um `userId` (RN-110).

## Estado da migração

| Fase | Status |
|------|--------|
| Fase 1 — Scaffold Express + docs | Concluída |
| Fase 2 — Auth (better-auth) + `/me` | Concluída |
| Fase 3 — Domain layer + testes unitários | Concluída |
| Fase 4 — CRUD + HATEOAS por entidade | Concluída |
| Fase 5 — Dashboard, calendário, projeções, busca | Concluída |
| Fase 6 — OpenAPI, polish | Concluída |

## Endpoints

Base: `http://localhost:3004/api/v1`

PostgreSQL: `192.168.0.100:5432` (database `finances`, ver `DATABASE_URL` no `.env`).

Ver [API-CONTRACTS.md](./API-CONTRACTS.md) e `GET /api/v1/openapi.json`.

## Código legado

Regras de domínio em [../src/domain/finance/](../src/domain/finance/).
