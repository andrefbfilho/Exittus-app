# Exittus — Backend

API REST para o sistema de CRM e Indicadores da Exittus.

## Stack
- **Node.js 18+** com Express
- **SQLite** via better-sqlite3 (arquivo local, zero configuração)
- **JWT** para autenticação (tokens de 8h)
- **bcryptjs** para senhas

---

## Rodando localmente

```bash
# 1. Instale as dependências
npm install

# 2. Configure as variáveis de ambiente
cp .env.example .env
# Edite o .env e defina um JWT_SECRET forte

# 3. Crie o banco e os dados iniciais
npm run seed

# 4. Inicie o servidor
npm run dev        # com hot-reload (desenvolvimento)
npm start          # sem hot-reload (produção)
```

O servidor sobe em `http://localhost:3000`.

---

## Deploy no Railway (passo a passo)

### 1. Suba o código no GitHub

```bash
git init
git add .
git commit -m "feat: backend Exittus"
# Crie um repositório em github.com e conecte:
git remote add origin https://github.com/SEU_USUARIO/exittus-backend.git
git push -u origin main
```

### 2. Crie o projeto no Railway

1. Acesse [railway.app](https://railway.app) e faça login com o GitHub
2. **New Project → Deploy from GitHub Repo**
3. Selecione o repositório `exittus-backend`
4. Railway detecta Node.js automaticamente

### 3. Adicione o Volume para o SQLite

> ⚠️ **Importante**: sem o volume, o banco apaga no redeploy.

1. No painel do serviço → aba **Volumes**
2. **Add Volume** → Mount Path: `/data`
3. Salve

### 4. Configure as variáveis de ambiente

No painel do Railway → aba **Variables**, adicione:

| Variável | Valor |
|----------|-------|
| `JWT_SECRET` | (gere com o comando abaixo) |
| `DB_PATH` | `/data/exittus.db` |
| `NODE_ENV` | `production` |
| `FRONTEND_URL` | URL do seu frontend (ou `*`) |

**Gerar JWT_SECRET:**
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### 5. Execute o seed no Railway

No painel do Railway → aba **Settings → Deploy** → **Railway CLI** ou via terminal:

```bash
# Usando Railway CLI (instale com: npm i -g @railway/cli)
railway run node seed.js
```

Ou adicione temporariamente ao `package.json`:
```json
"scripts": {
  "start": "node seed.js && node server.js"
}
```
Remova depois do primeiro deploy.

### 6. Gere a URL pública

Railway → aba **Settings → Networking → Generate Domain**

Você receberá uma URL tipo: `https://exittus-backend-production.up.railway.app`

---

## Usuários iniciais (após seed)

| E-mail | Senha | Papel |
|--------|-------|-------|
| admin@exittus.com.br | Admin@2026 | Admin — acesso total |
| ana@exittus.com.br | Exittus@123 | Analista — vê sua carteira |
| carlos@exittus.com.br | Exittus@123 | Analista — vê sua carteira |
| maria@exittus.com.br | Exittus@123 | Analista — vê sua carteira |

> ⚠️ **Troque todas as senhas após o primeiro acesso!**

### Papéis de usuário

| Papel | Permissões |
|-------|-----------|
| `admin` | Tudo: ver todos os clientes, criar/editar/remover qualquer registro, gerenciar usuários |
| `analyst` | Ver e editar apenas clientes da sua carteira (campo `responsible`) |
| `viewer` | Somente leitura (a ser implementado no frontend) |

---

## Referência da API

Todas as rotas (exceto `/auth/login`) exigem o header:
```
Authorization: Bearer <token>
```

### Autenticação

| Método | Rota | Descrição |
|--------|------|-----------|
| POST | `/auth/login` | Login — retorna `{ token, user }` |
| GET | `/auth/me` | Dados do usuário logado |
| PUT | `/auth/password` | Alterar própria senha |

**Exemplo de login:**
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@exittus.com.br","password":"Admin@2026"}'
```

---

### Clientes

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/clients` | Lista (filtros: `classification`, `status`, `responsible`, `search`) |
| POST | `/api/clients` | Cria cliente |
| GET | `/api/clients/:id` | Busca por ID (inclui contatos) |
| PUT | `/api/clients/:id` | Atualiza (campos parciais aceitos) |
| DELETE | `/api/clients/:id` | Remove (admin only) |

**Campos do cliente:**
```json
{
  "name": "Empresa XYZ Ltda",
  "cnpj": "00.000.000/0001-00",
  "segment": "Comércio",
  "classification": "A",
  "status": "active",
  "responsible": "Ana",
  "monthly_fee": 1500,
  "start_date": "2024-01",
  "notes": "Observações internas"
}
```

**Status válidos:** `active`, `at-risk`, `churned`
**Classificações válidas:** `A`, `B`, `C`

---

### Contatos (histórico)

| Método | Rota | Descrição |
|--------|------|-----------|
| POST | `/api/contacts/:clientId` | Registra contato |
| GET | `/api/contacts/:clientId` | Lista contatos do cliente |
| DELETE | `/api/contacts/:id` | Remove contato |

**Campos do contato:**
```json
{
  "type": "WhatsApp",
  "description": "Enviou documentos do mês.",
  "date": "2026-03-20"
}
```

**Tipos válidos:** `WhatsApp`, `E-mail`, `Telefone`, `Reunião`, `Onvio`, `Outro`

---

### Indicadores (KPIs)

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/kpis` | Lista todos (query: `year`) |
| POST | `/api/kpis` | Cria registro mensal |
| GET | `/api/kpis/:id` | Busca por ID |
| PUT | `/api/kpis/:id` | Atualiza (campos parciais aceitos) |
| DELETE | `/api/kpis/:id` | Remove (admin only) |

**Campos dos KPIs:**
```json
{
  "month": 3,
  "year": 2026,
  "newClients": 4,
  "totalClients": 61,
  "revenue": 63400,
  "avgResponseTime": 17,
  "deliveryOnTime": 96,
  "kickoffRate": 100,
  "churnCount": 1,
  "inadimplencia": 400,
  "retrabalhoCount": 2,
  "popsCreated": 4
}
```

---

### Usuários (admin)

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/users` | Lista usuários |
| POST | `/api/users` | Cria usuário |
| PUT | `/api/users/:id` | Atualiza dados |
| PUT | `/api/users/:id/password` | Redefine senha |
| DELETE | `/api/users/:id` | Desativa usuário |

---

## Health Check

```bash
curl https://sua-url.railway.app/health
# { "status": "ok", "app": "Exittus", "timestamp": "..." }
```

---

## Conectando o Frontend ao Backend

No frontend React, substitua as chamadas de `window.storage` por chamadas à API:

```javascript
// Login
const { token, user } = await fetch('/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password })
}).then(r => r.json());

// Salve o token (sessionStorage para segurança)
sessionStorage.setItem('exittus_token', token);

// Requisição autenticada
const clients = await fetch('/api/clients', {
  headers: { 'Authorization': `Bearer ${token}` }
}).then(r => r.json());
```
