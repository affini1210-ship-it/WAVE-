/**
 * WAVE — Rotas de administração (apenas IDs 1-5 e roles admin/owner)
 *
 * Atualizações:
 *  POST   /api/admin/updates                 - cria atualização (com itens)
 *  PUT    /api/admin/updates/:id             - edita atualização
 *  DELETE /api/admin/updates/:id             - apaga atualização
 *  POST   /api/admin/updates/:id/items       - adiciona item à atualização
 *  DELETE /api/admin/updates/items/:itemId   - remove item
 *
 * Loja:
 *  POST   /api/admin/products
 *  PUT    /api/admin/products/:id
 *  DELETE /api/admin/products/:id
 *
 * Eventos:
 *  POST   /api/admin/events
 *  PUT    /api/admin/events/:id
 *  DELETE /api/admin/events/:id
 *
 * Stats:
 *  PUT    /api/admin/stats                   - atualiza online_players, etc
 *
 * Usuários:
 *  GET    /api/admin/users
 *  PUT    /api/admin/users/:id/ban
 *  PUT    /api/admin/users/:id/role
 */
const express = require('express');
const db = require('../database/db');
const { loadUser, requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Toda rota deste arquivo exige login + admin
router.use(loadUser, requireAuth, requireAdmin);

async function logAction(req, action, target_type, target_id, details = null) {
  try {
    await db.execute(
      `INSERT INTO wave_admin_log (admin_id, action, target_type, target_id, details, ip_address)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        action,
        target_type,
        target_id,
        typeof details === 'string' ? details : JSON.stringify(details),
        req.ip,
      ]
    );
  } catch (e) {
    console.error('log error', e.message);
  }
}

// ============ ATUALIZAÇÕES ============
router.post('/updates', async (req, res) => {
  try {
    const { title, subtitle, update_date, is_new = 1, published = 1, items = [] } = req.body || {};
    if (!title || !update_date) {
      return res.status(400).json({ error: 'Título e data são obrigatórios.' });
    }
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      const [result] = await conn.execute(
        `INSERT INTO wave_updates (title, subtitle, update_date, is_new, published, author_id)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [title, subtitle || null, update_date, is_new ? 1 : 0, published ? 1 : 0, req.user.id]
      );
      const updateId = result.insertId;

      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        if (!it.category || !it.description) continue;
        await conn.execute(
          `INSERT INTO wave_update_items (update_id, category, type, description, sort_order)
           VALUES (?, ?, ?, ?, ?)`,
          [updateId, it.category, it.type || 'NOVIDADE', it.description, i]
        );
      }
      await conn.commit();
      await logAction(req, 'update.create', 'update', updateId, { title });
      res.status(201).json({ id: updateId });
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error('admin/updates POST', err);
    res.status(500).json({ error: 'Erro ao criar atualização.' });
  }
});

router.put('/updates/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { title, subtitle, update_date, is_new, published } = req.body || {};
    const fields = [];
    const params = [];
    if (title !== undefined) { fields.push('title = ?'); params.push(title); }
    if (subtitle !== undefined) { fields.push('subtitle = ?'); params.push(subtitle); }
    if (update_date !== undefined) { fields.push('update_date = ?'); params.push(update_date); }
    if (is_new !== undefined) { fields.push('is_new = ?'); params.push(is_new ? 1 : 0); }
    if (published !== undefined) { fields.push('published = ?'); params.push(published ? 1 : 0); }
    if (!fields.length) return res.status(400).json({ error: 'Nada para atualizar.' });
    params.push(id);
    await db.execute(`UPDATE wave_updates SET ${fields.join(', ')} WHERE id = ?`, params);
    await logAction(req, 'update.edit', 'update', id, req.body);
    res.json({ ok: true });
  } catch (err) {
    console.error('admin/updates PUT', err);
    res.status(500).json({ error: 'Erro ao atualizar.' });
  }
});

router.delete('/updates/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await db.execute('DELETE FROM wave_updates WHERE id = ?', [id]);
    await logAction(req, 'update.delete', 'update', id);
    res.json({ ok: true });
  } catch (err) {
    console.error('admin/updates DELETE', err);
    res.status(500).json({ error: 'Erro ao excluir.' });
  }
});

router.post('/updates/:id/items', async (req, res) => {
  try {
    const update_id = parseInt(req.params.id, 10);
    const { category, type = 'NOVIDADE', description, sort_order = 0 } = req.body || {};
    if (!category || !description) {
      return res.status(400).json({ error: 'Categoria e descrição são obrigatórias.' });
    }
    const [r] = await db.execute(
      'INSERT INTO wave_update_items (update_id, category, type, description, sort_order) VALUES (?, ?, ?, ?, ?)',
      [update_id, category, type, description, sort_order]
    );
    res.status(201).json({ id: r.insertId });
  } catch (err) {
    console.error('admin items POST', err);
    res.status(500).json({ error: 'Erro ao adicionar item.' });
  }
});

router.delete('/updates/items/:itemId', async (req, res) => {
  try {
    await db.execute('DELETE FROM wave_update_items WHERE id = ?', [parseInt(req.params.itemId, 10)]);
    res.json({ ok: true });
  } catch (err) {
    console.error('admin items DELETE', err);
    res.status(500).json({ error: 'Erro ao remover item.' });
  }
});

// ============ LOJA ============
router.post('/products', async (req, res) => {
  try {
    const { name, description, price, category = 'geral', image_url, featured = 0, stock } = req.body || {};
    if (!name || price == null) return res.status(400).json({ error: 'Nome e preço obrigatórios.' });
    const [r] = await db.execute(
      `INSERT INTO wave_products (name, description, price, category, image_url, featured, stock)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [name, description || null, price, category, image_url || null, featured ? 1 : 0, stock || null]
    );
    await logAction(req, 'product.create', 'product', r.insertId, { name });
    res.status(201).json({ id: r.insertId });
  } catch (err) {
    console.error('admin/products POST', err);
    res.status(500).json({ error: 'Erro ao criar produto.' });
  }
});

router.put('/products/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const fields = [];
    const params = [];
    ['name', 'description', 'price', 'category', 'image_url', 'featured', 'active', 'stock'].forEach(k => {
      if (req.body[k] !== undefined) {
        fields.push(`${k} = ?`);
        params.push(['featured', 'active'].includes(k) ? (req.body[k] ? 1 : 0) : req.body[k]);
      }
    });
    if (!fields.length) return res.status(400).json({ error: 'Nada para atualizar.' });
    params.push(id);
    await db.execute(`UPDATE wave_products SET ${fields.join(', ')} WHERE id = ?`, params);
    await logAction(req, 'product.edit', 'product', id, req.body);
    res.json({ ok: true });
  } catch (err) {
    console.error('admin/products PUT', err);
    res.status(500).json({ error: 'Erro ao atualizar produto.' });
  }
});

router.delete('/products/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await db.execute('DELETE FROM wave_products WHERE id = ?', [id]);
    await logAction(req, 'product.delete', 'product', id);
    res.json({ ok: true });
  } catch (err) {
    console.error('admin/products DELETE', err);
    res.status(500).json({ error: 'Erro ao excluir produto.' });
  }
});

// ============ EVENTOS ============
router.post('/events', async (req, res) => {
  try {
    const {
      title, subtitle, description, event_date, start_time, end_time,
      prize_text, prize_amount, type = 'classificatoria',
    } = req.body || {};
    if (!title || !event_date) return res.status(400).json({ error: 'Título e data obrigatórios.' });
    const [r] = await db.execute(
      `INSERT INTO wave_events (title, subtitle, description, event_date, start_time, end_time,
                                prize_text, prize_amount, type)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [title, subtitle || null, description || null, event_date, start_time || null, end_time || null,
       prize_text || null, prize_amount || null, type]
    );
    await logAction(req, 'event.create', 'event', r.insertId, { title });
    res.status(201).json({ id: r.insertId });
  } catch (err) {
    console.error('admin/events POST', err);
    res.status(500).json({ error: 'Erro ao criar evento.' });
  }
});

router.put('/events/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const fields = [];
    const params = [];
    ['title', 'subtitle', 'description', 'event_date', 'start_time', 'end_time',
     'prize_text', 'prize_amount', 'type', 'active'].forEach(k => {
      if (req.body[k] !== undefined) {
        fields.push(`${k} = ?`);
        params.push(k === 'active' ? (req.body[k] ? 1 : 0) : req.body[k]);
      }
    });
    if (!fields.length) return res.status(400).json({ error: 'Nada para atualizar.' });
    params.push(id);
    await db.execute(`UPDATE wave_events SET ${fields.join(', ')} WHERE id = ?`, params);
    await logAction(req, 'event.edit', 'event', id, req.body);
    res.json({ ok: true });
  } catch (err) {
    console.error('admin/events PUT', err);
    res.status(500).json({ error: 'Erro ao atualizar evento.' });
  }
});

router.delete('/events/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await db.execute('DELETE FROM wave_events WHERE id = ?', [id]);
    await logAction(req, 'event.delete', 'event', id);
    res.json({ ok: true });
  } catch (err) {
    console.error('admin/events DELETE', err);
    res.status(500).json({ error: 'Erro ao excluir evento.' });
  }
});

// ============ STATS ============
router.put('/stats', async (req, res) => {
  try {
    const { online_players, peak_players_today, total_accounts, events_count, uptime_percent } = req.body || {};
    await db.execute(
      `INSERT INTO wave_server_stats (id, online_players, peak_players_today, total_accounts, events_count, uptime_percent)
       VALUES (1, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         online_players = VALUES(online_players),
         peak_players_today = VALUES(peak_players_today),
         total_accounts = VALUES(total_accounts),
         events_count = VALUES(events_count),
         uptime_percent = VALUES(uptime_percent)`,
      [online_players ?? 0, peak_players_today ?? 0, total_accounts ?? 0, events_count ?? 0, uptime_percent ?? 99.0]
    );
    await logAction(req, 'stats.update', 'stats', 1, req.body);
    res.json({ ok: true });
  } catch (err) {
    console.error('admin/stats PUT', err);
    res.status(500).json({ error: 'Erro ao atualizar stats.' });
  }
});

// ============ USUÁRIOS ============
router.get('/users', async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit || '100', 10), 500);
    const search = req.query.q;
    let where = '1=1';
    const params = [];
    if (search) {
      where += ' AND (username LIKE ? OR display_name LIKE ? OR id = ?)';
      params.push(`%${search}%`, `%${search}%`, parseInt(search, 10) || 0);
    }
    const [rows] = await db.execute(
      `SELECT id, username, display_name, role, is_banned, created_at, last_login
         FROM wave_users
        WHERE ${where}
        ORDER BY id ASC LIMIT ?`,
      [...params, limit]
    );
    res.json({ users: rows });
  } catch (err) {
    console.error('admin/users GET', err);
    res.status(500).json({ error: 'Erro ao listar usuários.' });
  }
});

router.put('/users/:id/ban', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const banned = req.body.banned ? 1 : 0;
    await db.execute('UPDATE wave_users SET is_banned = ? WHERE id = ?', [banned, id]);
    await logAction(req, banned ? 'user.ban' : 'user.unban', 'user', id);
    res.json({ ok: true });
  } catch (err) {
    console.error('admin/users ban', err);
    res.status(500).json({ error: 'Erro ao banir.' });
  }
});

router.put('/users/:id/role', async (req, res) => {
  try {
    // Apenas owner (id=1) pode mudar roles
    if (req.user.id !== 1 && req.user.role !== 'owner') {
      return res.status(403).json({ error: 'Apenas o owner pode mudar roles.' });
    }
    const id = parseInt(req.params.id, 10);
    const { role } = req.body || {};
    if (!['player', 'mod', 'admin', 'owner'].includes(role)) {
      return res.status(400).json({ error: 'Role inválido.' });
    }
    await db.execute('UPDATE wave_users SET role = ? WHERE id = ?', [role, id]);
    await logAction(req, 'user.role_change', 'user', id, { role });
    res.json({ ok: true });
  } catch (err) {
    console.error('admin/users role', err);
    res.status(500).json({ error: 'Erro ao mudar role.' });
  }
});

module.exports = router;
