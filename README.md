# Finansee

Ferramenta web de **finanças pessoais** para acompanhar o mês financeiro de ponta a ponta: quanto entrou, quanto já saiu, o que ainda falta pagar e quanto dá para gastar por dia.

Você cadastra receitas, contas fixas, cartões, compras parceladas e gastos avulsos. O sistema organiza tudo em um **período financeiro** (ex.: do dia 5 ao dia 4) e mostra saldo, calendário, faturas e projeções com base nesse ciclo.

## Para que serve

| Área | O que você faz |
|------|----------------|
| **Dashboard** | Visão do mês: receita, reserva, fixos, faturas, parcelas e gastos avulsos |
| **Receitas** | Entradas únicas ou recorrentes (salário, freelas, etc.) |
| **Despesas fixas** | Aluguel, internet, reserva de emergência — com registro de pagamento por mês |
| **Cartões** | Limite, fechamento e vencimento; faturas com valor esperado vs. real |
| **Parcelamentos** | Compras no cartão (entram na fatura) ou em dinheiro (timeline de parcelas) |
| **Gastos avulsos** | Saídas pontuais fora de fixos e faturas |
| **Calendário** | Entradas, vencimentos e compromissos do período |
| **Patrimônio** | Saldo, dívidas e movimentações |
| **Perfil** | Dia de início do período financeiro, avatar e preferências |

Cada pessoa tem sua conta isolada (login com e-mail e senha).

## Como funciona o mês financeiro

No perfil você define o **dia de início do período** (ex.: dia 5). A partir daí o dashboard segue esta ordem:

1. **Receita** do período  
2. **Reserva de emergência** (despesa fixa especial)  
3. **Demais despesas fixas**  
4. **Faturas de cartão** (parcelas do cartão + valor real editável)  
5. **Gastos avulsos** restantes  

Com isso o app calcula saldo atual, quanto já saiu, quanto falta e uma **meta de gasto diário** saudável até o fim do período.

## Como rodar

### Pré-requisitos

- [Node.js 24.16.0](https://nodejs.org/) — na raiz há `.nvmrc`; use `nvm use`
- [Docker](https://www.docker.com/) — PostgreSQL local via Compose

### 1. Instalar dependências

Na **raiz** do repositório (não rode `npm install` dentro de `api/` ou `frontend/`):

```bash
nvm use
npm install
```

### 2. Configurar env e subir o banco

Na **raiz** do repositório:

```bash
cp .env.example .env
cd api && docker compose up -d
```

### 3. Preparar o banco de dados

**Primeira vez** (dados de exemplo):

```bash
cd api
npm run db:setup
```

**Banco já existente** (só aplicar migrações):

```bash
cd api
npx prisma migrate deploy
```

### 4. Iniciar a API

```bash
npm run dev:api
```

API em **http://localhost:3001**

### 5. Iniciar o frontend

Em outro terminal:

```bash
npm run dev:frontend
```

App em **http://localhost:5173**

O frontend encaminha `/api` e `/uploads` para a API automaticamente — não precisa configurar `VITE_API_URL` em dev.

### 6. Entrar no app

Abra **http://localhost:5173** e:

- **Cadastre-se** pela tela de login, ou  
- **Crie um admin** pela linha de comando:

```bash
npm run create-admin -- seu@email.com suaSenha123 "Seu Nome"
```

Se usou `npm run db:setup`, já existe um usuário de teste no banco — ainda assim é preciso **criar a senha** (cadastro no app ou `create-admin` acima).

## Resumo rápido (copiar e colar)

```bash
nvm use && npm install
cp .env.example .env
cd api && docker compose up -d && npm run db:setup
npm run dev:api        # terminal 1 — API :3001
npm run dev:frontend   # terminal 2 — app :5173
```

Depois acesse http://localhost:5173 e faça login ou cadastro.

## Portas

| O quê | URL |
|-------|-----|
| Aplicativo | http://localhost:5173 |
| API | http://localhost:3001 |
| PostgreSQL | localhost:5432 |

## Comandos úteis

| Comando | O que faz |
|---------|-----------|
| `npm run dev:api` | Sobe só a API |
| `npm run dev:frontend` | Sobe só o frontend |
| `npm run build` | Build de produção (API + frontend) |
| `npm test` | Roda testes |
| `npm run create-admin -- email senha` | Cria usuário administrador |
| `npm run release` | Build local + upload + apply no servidor |
| CI → Deploy | Após CI verde na `main`, deploy no Pi (self-hosted) |

Variáveis de ambiente: [docs/ENV.md](./docs/ENV.md). Deploy: [docs/DEPLOY.md](./docs/DEPLOY.md).

## Documentação técnica

Para arquitetura, regras de negócio, HATEOAS e deploy em produção:

- [docs/README.md](./docs/README.md) — índice geral  
- [docs/DEPLOY.md](./docs/DEPLOY.md) — release local → servidor  
- [api/docs/README.md](./api/docs/README.md) — domínio e API  
- [frontend/docs/README.md](./frontend/docs/README.md) — interface e rotas  
- [docs/TESTING.md](./docs/TESTING.md) — testes  
