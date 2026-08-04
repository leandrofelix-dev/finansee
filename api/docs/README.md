# Documentação da API — Índice

Este diretório documenta a API de finanças pessoais para **humanos e LLMs**. Leia os arquivos nesta ordem ao entrar no projeto.

## Arquivos

| Arquivo | Conteúdo |
|---------|----------|
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Camadas (HTTP → Application → Domain → Infrastructure), fluxo de request |
| [DOMAIN.md](./DOMAIN.md) | Entidades, enums, glossário do domínio financeiro |
| [BUSINESS-RULES.md](./BUSINESS-RULES.md) | Regras de negócio numeradas (RN-001, RN-002, …) — **fonte da verdade** |
| [HATEOAS.md](./HATEOAS.md) | Formato de resposta, relações `_links`, `_actions` condicionais |
| [API-CONTRACTS.md](./API-CONTRACTS.md) | Resumo de endpoints + exemplos; OpenAPI em `/api/v1/openapi.json` |

## Documentação compartilhada (monorepo)

| Arquivo | Conteúdo |
|---------|----------|
| [../../docs/ENV.md](../../docs/ENV.md) | Variáveis de ambiente e portas |
| [../../docs/AUTH.md](../../docs/AUTH.md) | Sessão, better-auth, cookies |
| [../../docs/TESTING.md](../../docs/TESTING.md) | Como rodar testes |

## Princípios

1. **Regras só na API** — cálculos de saldo, projeções, calendário, recorrências, alocação por categoria.
2. **HATEOAS** — o frontend renderiza botões/formulários apenas para `_links` / `_actions` presentes no payload.
3. **Multi-tenant por usuário** — todo recurso pertence a um `userId` (RN-110).

## Estado

Migração **concluída**. API Express com auth, CRUD HATEOAS, agregados (dashboard, calendário, projeções, busca) e OpenAPI.

## Endpoints

Base: `http://localhost:3001/api/v1`

PostgreSQL via Docker (`api/docker-compose.yml`) ou `FINANSEE_DATABASE_URL` no `.env` da raiz.

Ver [API-CONTRACTS.md](./API-CONTRACTS.md) e `GET /api/v1/openapi.json`.

## Código

Regras de domínio: [../src/domain/finance/](../src/domain/finance/).
