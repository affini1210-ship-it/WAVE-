/**
 * WAVE — Middlewares de autenticação e permissão
 *
 * Regra de admin: usuário cujo `id` está em ADMIN_IDS (default 1-5)
 * OU cujo `role` é 'admin' / 'owner'.
 */
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'change-me';

const ADMIN_IDS = (process.env.ADMIN_IDS || '1,2,3,4,5')
  .split(',')
  .map(s => parseInt(s.trim(), 10))
  .filter(Number.isInteger);

function isAdminId(userId) {
  return ADMIN_IDS.includes(parseInt(userId, 10));
}

/**
 * Lê o token do cookie httpOnly OU do header Authorization.
 * Anexa req.user se válido. NÃO bloqueia.
 */
function loadUser(req, res, next) {
  let token = null;
  if (req.cookies && req.cookies.wave_token) token = req.cookies.wave_token;
  else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.slice(7);
  }
  if (!token) return next();
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = {
      id: payload.id,
      username: payload.username,
      role: payload.role,
      isAdmin: isAdminId(payload.id) || ['admin', 'owner'].includes(payload.role),
    };
  } catch {
    // token inválido, ignora
  }
  next();
}

/** Bloqueia se não tiver login */
function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Sessão não encontrada. Faça login.' });
  }
  next();
}

/** Bloqueia se não for admin (ID 1-5 ou role admin/owner) */
function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Faça login para continuar.' });
  }
  if (!req.user.isAdmin) {
    return res.status(403).json({ error: 'Apenas administradores podem fazer isso.' });
  }
  next();
}

/** Assina o JWT */
function signToken(user) {
  return jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

module.exports = {
  loadUser,
  requireAuth,
  requireAdmin,
  signToken,
  isAdminId,
  ADMIN_IDS,
};
