# 🌊 WAVE — Cidade PvP

Site oficial do servidor WAVE com backend Node.js conectado ao MySQL/MariaDB (HeidiSQL).

## ✨ O que está incluído

- **Landing page** com hero animado (canvas com **teia de partículas que segue o mouse**)
- **Loja** de produtos (com busca e filtro por categoria)
- **Cronograma** de eventos da semana
- **Atualizações** (changelog) com itens por categoria
- **Leaderboard** (Win Rate 30% + K/D 25% + Posição 25% + Kills/Partida 20%)
- **Ranking** por modalidade (Ranqueada/Evento/Solo-Duo/Squad) e etapa
- **Login + Cadastro** com JWT em cookie httpOnly
- **Painel Admin** restrito aos IDs 1-5 (configurável no `.env`):
  - postar atualizações com itens dinâmicos
  - cadastrar produtos da loja
  - criar eventos do cronograma
  - editar estatísticas do servidor
  - banir/desbanir usuários
- **Auditoria** de ações administrativas (tabela `wave_admin_log`)

## 🚀 Instalação

### 1) Pré-requisitos

- **Node.js 18+** ([nodejs.org](https://nodejs.org))
- **MySQL ou MariaDB** rodando localmente (com **HeidiSQL** já conectado)

### 2) Instalar dependências

Abra o terminal na pasta do projeto e rode:

```bash
npm install
```

### 3) Configurar o `.env`

Copie `.env.example` para `.env`:

**Windows (Prompt):**
```cmd
copy .env.example .env
```

**Linux/Mac:**
```bash
cp .env.example .env
```

Abra o `.env` e preencha pelo menos:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=sua_senha_do_mysql
DB_NAME=wave

JWT_SECRET=cole_aqui_uma_string_aleatoria_longa

ADMIN_IDS=1,2,3,4,5

DISCORD_INVITE=https://discord.gg/g3Szs6vA
```

> 💡 Para gerar um `JWT_SECRET` seguro, no terminal: `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`

### 4) Criar o banco e os usuários admin

Você tem **duas opções**:

#### Opção A — Tudo automático (recomendado)

```bash
npm run init-db
```

Esse comando:
1. Cria o database `wave` (se não existir)
2. Importa todas as tabelas do `database/schema.sql`
3. Cria 5 usuários admin com senha padrão

#### Opção B — Manual via HeidiSQL

1. Abra o HeidiSQL e crie um database chamado `wave`
2. Selecione o database
3. Vá em **Arquivo → Carregar arquivo SQL** → escolha `database/schema.sql`
4. Execute (F9)
5. Depois rode `npm run init-db` para criar os admins

### 5) Iniciar o servidor

```bash
npm start
```

Ou em modo desenvolvimento (reinicia ao salvar):

```bash
npm run dev
```

Acesse em: **http://localhost:3000**

## 🔑 Login Inicial

Depois do `init-db`, você pode entrar com:

| Usuário  | Senha       | Permissão |
|----------|-------------|-----------|
| admin1   | wave@admin  | OWNER (ID 1) |
| admin2   | wave@admin  | ADMIN (ID 2) |
| admin3   | wave@admin  | ADMIN (ID 3) |
| admin4   | wave@admin  | ADMIN (ID 4) |
| admin5   | wave@admin  | ADMIN (ID 5) |

> ⚠️ **TROQUE A SENHA** assim que fizer o primeiro login (use o painel admin ou o endpoint `/api/auth/change-password`).

## 📝 Como funciona o sistema de admin

- Qualquer usuário cujo `id` está em `ADMIN_IDS` (no `.env`) tem acesso ao painel `/admin`.
- Por padrão `ADMIN_IDS=1,2,3,4,5` — os 5 primeiros usuários cadastrados.
- Para adicionar mais admins, **edite o `.env`** e adicione o ID na lista, ex: `ADMIN_IDS=1,2,3,4,5,12,17` e reinicie o servidor.
- O usuário com ID 1 é o **owner** e é o único que pode mudar `role` de outros usuários.

## 📁 Estrutura do projeto

```
wave/
├── server.js                 # entry point Express
├── package.json
├── .env.example              # config de exemplo (copie p/ .env)
│
├── database/
│   ├── schema.sql            # importe no HeidiSQL
│   ├── init.js               # cria admins iniciais
│   └── db.js                 # pool MySQL
│
├── middleware/
│   └── auth.js               # JWT + permissões
│
├── routes/
│   ├── auth.js               # /api/auth/*  (login, register, me)
│   ├── api.js                # /api/* públicas (stats, updates, etc)
│   └── admin.js              # /api/admin/* (apenas IDs 1-5)
│
└── public/                   # arquivos estáticos
    ├── index.html            # landing
    ├── loja.html
    ├── cronograma.html
    ├── atualizacoes.html
    ├── leaderboard.html
    ├── ranking.html
    ├── login.html
    ├── register.html
    ├── admin.html
    │
    ├── css/
    │   ├── style.css         # base + nav + footer + reveal
    │   ├── home.css          # hero + sections da landing
    │   └── pages.css         # estilos das páginas internas
    │
    └── js/
        ├── main.js           # helpers (toast, api, nav, counters)
        ├── auth.js           # cliente de auth
        ├── layout.js         # injeta nav e footer
        └── effects.js        # canvas: ondas + teia interativa
```

## 🌐 Endpoints da API

### Públicos

```
GET  /api/health
GET  /api/config
GET  /api/stats
GET  /api/updates              ?limit=20
GET  /api/updates/:id
GET  /api/events               ?week=current|upcoming|all
GET  /api/products             ?category=&q=
GET  /api/leaderboard          ?limit=50&q=
GET  /api/ranking              ?category=ranqueada&stage=1&limit=100
```

### Auth

```
POST /api/auth/register        { username, password, display_name? }
POST /api/auth/login           { username, password }
POST /api/auth/logout
GET  /api/auth/me
POST /api/auth/change-password { current_password, new_password }
```

### Admin (requer ID em ADMIN_IDS)

```
POST   /api/admin/updates
PUT    /api/admin/updates/:id
DELETE /api/admin/updates/:id
POST   /api/admin/updates/:id/items
DELETE /api/admin/updates/items/:itemId

POST   /api/admin/products
PUT    /api/admin/products/:id
DELETE /api/admin/products/:id

POST   /api/admin/events
PUT    /api/admin/events/:id
DELETE /api/admin/events/:id

PUT    /api/admin/stats

GET    /api/admin/users        ?q=
PUT    /api/admin/users/:id/ban    { banned: true|false }
PUT    /api/admin/users/:id/role   { role: 'player'|'mod'|'admin'|'owner' }
```

## 🐛 Problemas comuns

**"ECONNREFUSED" ao iniciar:**
- O MySQL não está rodando. Inicie o serviço (XAMPP, MAMP, mysqld, etc).

**"Access denied for user":**
- Senha errada no `.env` ou usuário sem permissão. Cheque `DB_USER`/`DB_PASSWORD`.

**"Unknown database 'wave'":**
- Você não rodou `npm run init-db` nem importou o schema. Faça um dos dois.

**Site abre mas as páginas não carregam dados:**
- Abra o console do navegador (F12) e veja erros. Provavelmente é falta de tabelas ou banco vazio (normal antes da primeira partida/cadastro).

## 📜 Licença

MIT — use à vontade.

---

**Bom jogo, e que vença o melhor. 🌊**
