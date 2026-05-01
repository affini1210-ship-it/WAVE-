/**
 * WAVE — Servidor principal
 *
 * Sobe Express + estáticos + APIs
 * Rode com: npm start (ou npm run dev pra hot reload)
 */
require('dotenv').config();
console.log('DB_HOST:', process.env.DB_HOST);

const path = require('path');
const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');

const authRoutes = require('./routes/auth');
const apiRoutes = require('./routes/api');
const adminRoutes = require('./routes/admin');
const { loadUser } = require('./middleware/auth');

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);

// Headers de segurança (CSP relaxada pro inline necessário)
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
}));
app.use(compression());
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true,
}));
app.use(express.json({ limit: '512kb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Logger leve
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const ms = Date.now() - start;
    if (req.path.startsWith('/api')) {
      console.log(`${req.method} ${req.path} → ${res.statusCode} (${ms}ms)`);
    }
  });
  next();
});

// Estáticos
app.use(express.static(path.join(__dirname, 'public'), {
  maxAge: process.env.NODE_ENV === 'production' ? '7d' : 0,
  setHeaders: (res, p) => {
    if (p.endsWith('.html')) res.setHeader('Cache-Control', 'no-cache');
  },
}));

// API
app.use('/api/auth', authRoutes);
app.use('/api', apiRoutes);
app.use('/api/admin', adminRoutes);

// Config pública pro front (Discord invite, etc)
app.get('/api/config', (req, res) => {
  res.json({
    discord_invite: process.env.DISCORD_INVITE || 'https://discord.gg/g3Szs6vA',
    site_name: 'WAVE',
  });
});

// Health
app.get('/api/health', (req, res) => res.json({ ok: true, ts: Date.now() }));

// Rotas amigáveis (sem .html)
const pages = ['index', 'loja', 'cronograma', 'atualizacoes', 'leaderboard', 'ranking', 'login', 'admin', 'register'];
for (const p of pages) {
  app.get('/' + (p === 'index' ? '' : p), (req, res) => {
    res.sendFile(path.join(__dirname, 'public', `${p}.html`));
  });
}

// 404 API
app.use('/api', (req, res) => res.status(404).json({ error: 'Rota não encontrada.' }));

// 404 página → manda pro index (SPA-friendly)
app.use((req, res) => {
  res.status(404).sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Handler global de erros
app.use((err, req, res, next) => {
  console.error('💥', err);
  res.status(500).json({ error: 'Erro interno do servidor.' });
});

app.listen(PORT, () => {
  console.log(`
--------------------------------------------------------------------------------------------
██╗    ██╗ █████╗ ██╗   ██╗███████╗    ██████╗ ██╗   ██╗██████╗ 
██║    ██║██╔══██╗██║   ██║██╔════╝    ██╔══██╗██║   ██║██╔══██╗
██║ █╗ ██║███████║██║   ██║█████╗      ██████╔╝██║   ██║██████╔╝
██║███╗██║██╔══██║╚██╗ ██╔╝██╔══╝      ██╔═══╝ ██║   ██║██╔═══╝ 
╚███╔███╔╝██║  ██║ ╚████╔╝ ███████╗    ██║     ╚██████╔╝██║     
 ╚══╝╚══╝ ╚═╝  ╚═╝  ╚═══╝  ╚══════╝    ╚═╝      ╚═════╝ ╚═╝     
--------------------------------------------------------------------------------------------
`);

  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(' WAVE PVP — Servidor online');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(` URL:    http://localhost:${PORT}`);
  console.log(` Modo:   ${process.env.NODE_ENV || 'development'}`);
  console.log(` Admins: IDs ${process.env.ADMIN_IDS || '1,2,3,4,5'}`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
});
