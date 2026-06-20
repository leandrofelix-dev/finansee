# Finanças Pessoais

Monorepo com API REST HATEOAS e frontend SPA. Toda regra de negócio vive na API; o frontend renderiza o que o payload permitir.

## Estrutura

| Pacote | Descrição | Docs |
|--------|-----------|------|
| [`api/`](./api/) | Express + Prisma + PostgreSQL + better-auth | [api/docs/README.md](./api/docs/README.md) |
| [`frontend/`](./frontend/) | Vite + React Router + Tailwind | [frontend/docs/README.md](./frontend/docs/README.md) |

Documentação compartilhada: [`docs/README.md`](./docs/README.md).

## Fluxo financeiro mensal

Após configurar o **dia de início do período** no perfil (`GET/PUT /api/v1/me/preferences`), o dashboard orienta o ciclo: receita → reserva (fixo `isEmergencyReserve`) → demais fixos → faturas (esperado das parcelas + real editável) → gastos avulsos. Regras RN-120–RN-125 em [`api/docs/BUSINESS-RULES.md`](./api/docs/BUSINESS-RULES.md).

## Início rápido

Requisitos: Node.js **24.16.0** (`.nvmrc` em cada pacote), Docker (PostgreSQL).

```bash
# 1. API
cd api
nvm use
cp .env.example .env   # ajuste DATABASE_URL se necessário
docker compose up -d
npm install
npm run db:setup       # primeira vez
npm run dev            # http://localhost:3001

# 2. Frontend (outro terminal)
cd frontend
nvm use
cp .env.example .env
npm install
npm run dev            # http://localhost:5173
```

Em desenvolvimento, o Vite faz proxy de `/api` e `/uploads` para a API em `localhost:3001`.

## Portas padrão

| Serviço | Porta |
|---------|-------|
| API | **3001** |
| Frontend (Vite) | **5173** |
| PostgreSQL | **5432** (Docker) |

Detalhes de variáveis de ambiente: [docs/ENV.md](./docs/ENV.md).

## Documentação (ordem sugerida)

1. [docs/ENV.md](./docs/ENV.md) — variáveis e portas
2. [docs/AUTH.md](./docs/AUTH.md) — sessão, cookies, better-auth
3. [docs/TESTING.md](./docs/TESTING.md) — testes
4. [api/docs/README.md](./api/docs/README.md) — domínio, regras, HATEOAS, contratos
5. [frontend/docs/README.md](./frontend/docs/README.md) — arquitetura UI, **design system**, rotas, Atomic Design

## Status

Migração do monolito Next.js **concluída**. Pacotes `api/` e `frontend/` são a base ativa do projeto.
