/**
 * WAVE — Rotas de autenticação
 *  POST /api/auth/register   - cria conta (jogador comum)
 *  POST /api/auth/login      - login com username + senha
 *  POST /api/auth/logout     - apaga cookie
 *  GET  /api/auth/me         - retorna dados do usuário logado
 *  POST /api/auth/change-password
 */
const express = require('express');
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');

const db = require('../database/db');
const { signToken, loadUser, requireAuth, isAdminId } = require('../middleware/auth');

const router = express.Router();

// Limita tentativas de login pra evitar brute force
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 12,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitas tentativas. Tente novamente em alguns minutos.' },
});

function setAuthCookie(res, token) {
  res.cookie('wave_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

// ============ REGISTRO ============
router.post('/register', async (req, res) => {
  try {
    const { username, password, display_name } = req.body || {};
    if (!username || !password) {
      return res.status(400).json({ error: 'Usuário e senha são obrigatórios.' });
    }
    if (username.length < 3 || username.length > 32) {
      return res.status(400).json({ error: 'Usuário deve ter entre 3 e 32 caracteres.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'A senha precisa ter ao menos 6 caracteres.' });
    }
    if (!/^[a-zA-Z0-9_.-]+$/.test(username)) {
      return res.status(400).json({ error: 'Use apenas letras, números, _ . - no usuário.' });
    }

    const [exist] = await db.execute(
      'SELECT id FROM wave_users WHERE username = ? LIMIT 1',
      [username]
    );
    if (exist.length) return res.status(409).json({ error: 'Esse usuário já existe.' });

    const hash = await bcrypt.hash(password, 10);
    const [result] = await db.execute(
      `INSERT INTO wave_users (username, display_name, password_hash, role)
       VALUES (?, ?, ?, 'player')`,
      [username, display_name || username, hash]
    );

    const user = {
      id: result.insertId,
      username,
      role: 'player',
    };
    const token = signToken(user);
    setAuthCookie(res, token);

    return res.status(201).json({
      user: { ...user, isAdmin: isAdminId(user.id) },
      token,
    });
  } catch (err) {
    console.error('register error', err);
    return res.status(500).json({ error: 'Erro interno ao registrar.' });
  }
});

// ============ LOGIN ============
router.post('/login', loginLimiter, async (req, res) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) {
      return res.status(400).json({ error: 'Informe usuário e senha.' });
    }

    const [rows] = await db.execute(
      'SELECT id, username, password_hash, role, is_banned FROM wave_users WHERE username = ? LIMIT 1',
      [username]
    );
    if (!rows.length) return res.status(401).json({ error: 'Usuário ou senha inválidos.' });

    const u = rows[0];
    if (u.is_banned) return res.status(403).json({ error: 'Esta conta foi banida.' });

    const ok = await bcrypt.compare(password, u.password_hash);
    if (!ok) return res.status(401).json({ error: 'Usuário ou senha inválidos.' });

    await db.execute('UPDATE wave_users SET last_login = NOW() WHERE id = ?', [u.id]);

    const token = signToken({ id: u.id, username: u.username, role: u.role });
    setAuthCookie(res, token);

    return res.json({
      user: {
        id: u.id,
        username: u.username,
        role: u.role,
        isAdmin: isAdminId(u.id) || ['admin', 'owner'].includes(u.role),
      },
      token,
    });
  } catch (err) {
    console.error('login error', err);
    return res.status(500).json({ error: 'Erro interno ao fazer login.' });
  }
});

// ============ LOGOUT ============
router.post('/logout', (req, res) => {
  res.clearCookie('wave_token');
  res.json({ ok: true });
});

// ============ ME ============
router.get('/me', loadUser, async (req, res) => {
  if (!req.user) return res.json({ user: null });
  try {
    const [rows] = await db.execute(
      'SELECT id, username, display_name, role, avatar_url, created_at, last_login FROM wave_users WHERE id = ? LIMIT 1',
      [req.user.id]
    );
    if (!rows.length) return res.json({ user: null });
    const u = rows[0];
    return res.json({
      user: {
        ...u,
        isAdmin: isAdminId(u.id) || ['admin', 'owner'].includes(u.role),
      },
    });
  } catch (err) {
    console.error('me error', err);
    return res.status(500).json({ error: 'Erro interno.' });
  }
});

// ============ TROCAR SENHA ============
router.post('/change-password', loadUser, requireAuth, async (req, res) => {
  try {
    const { current_password, new_password } = req.body || {};
    if (!current_password || !new_password) {
      return res.status(400).json({ error: 'Informe senha atual e nova senha.' });
    }
    if (new_password.length < 6) {
      return res.status(400).json({ error: 'Nova senha precisa ter ao menos 6 caracteres.' });
    }
    const [rows] = await db.execute(
      'SELECT password_hash FROM wave_users WHERE id = ? LIMIT 1',
      [req.user.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Usuário não encontrado.' });
    const ok = await bcrypt.compare(current_password, rows[0].password_hash);
    if (!ok) return res.status(401).json({ error: 'Senha atual incorreta.' });

    const hash = await bcrypt.hash(new_password, 10);
    await db.execute('UPDATE wave_users SET password_hash = ? WHERE id = ?', [hash, req.user.id]);
    return res.json({ ok: true });
  } catch (err) {
    console.error('change-password error', err);
    return res.status(500).json({ error: 'Erro interno.' });
  }
});

module.exports = router;
