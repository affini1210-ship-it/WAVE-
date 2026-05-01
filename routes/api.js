/**
 * WAVE — Rotas públicas (leitura)
 *  GET /api/stats              - jogadores online, contas, eventos, uptime
 *  GET /api/updates            - lista atualizações com itens
 *  GET /api/updates/:id        - uma atualização
 *  GET /api/events?week=current
 *  GET /api/products
 *  GET /api/leaderboard?type=user|clan&limit=50
 *  GET /api/ranking?category=ranqueada&stage=1&limit=100
 */
const express = require('express');
const db = require('../database/db');

const router = express.Router();

// ============ STATS ============
router.get('/stats', async (req, res) => {
  try {
    const [stats] = await db.execute(
      'SELECT online_players, peak_players_today, total_accounts, events_count, uptime_percent, updated_at FROM wave_server_stats WHERE id = 1'
    );
    // Conta total real de contas (caso o cron não tenha atualizado)
    const [users] = await db.execute('SELECT COUNT(*) AS n FROM wave_users');
    const [updates] = await db.execute('SELECT COUNT(*) AS n FROM wave_updates WHERE published = 1');

    const base = stats[0] || {
      online_players: 0,
      peak_players_today: 0,
      total_accounts: 0,
      events_count: 0,
      uptime_percent: 99.9,
    };

    res.json({
      online_players: base.online_players,
      peak_today: base.peak_players_today,
      total_accounts: Math.max(base.total_accounts, users[0].n),
      events_count: base.events_count,
      total_updates: updates[0].n,
      uptime_percent: parseFloat(base.uptime_percent),
      updated_at: base.updated_at,
    });
  } catch (err) {
    console.error('stats error', err);
    res.status(500).json({ error: 'Erro ao carregar estatísticas.' });
  }
});

// ============ ATUALIZAÇÕES ============
router.get('/updates', async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit || '20', 10), 50);
    const [rows] = await db.execute(
      `SELECT u.id, u.title, u.subtitle, u.update_date, u.is_new, u.author_id,
              usr.username AS author_name
         FROM wave_updates u
         LEFT JOIN wave_users usr ON usr.id = u.author_id
        WHERE u.published = 1
        ORDER BY u.update_date DESC, u.id DESC
        LIMIT ?`,
      [limit]
    );

    if (!rows.length) return res.json({ updates: [] });

    const ids = rows.map(r => r.id);
    const [items] = await db.query(
      `SELECT id, update_id, category, type, description, sort_order
         FROM wave_update_items
        WHERE update_id IN (?)
        ORDER BY update_id DESC, sort_order ASC, id ASC`,
      [ids]
    );

    const byUpdate = {};
    for (const it of items) {
      (byUpdate[it.update_id] = byUpdate[it.update_id] || []).push(it);
    }

    const updates = rows.map(r => ({
      ...r,
      items: byUpdate[r.id] || [],
      categories: [...new Set((byUpdate[r.id] || []).map(i => i.category))],
    }));

    res.json({ updates });
  } catch (err) {
    console.error('updates error', err);
    res.status(500).json({ error: 'Erro ao carregar atualizações.' });
  }
});

router.get('/updates/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!id) return res.status(400).json({ error: 'ID inválido.' });
    const [rows] = await db.execute(
      `SELECT u.*, usr.username AS author_name
         FROM wave_updates u
         LEFT JOIN wave_users usr ON usr.id = u.author_id
        WHERE u.id = ? LIMIT 1`,
      [id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Atualização não encontrada.' });
    const [items] = await db.execute(
      `SELECT id, category, type, description, sort_order
         FROM wave_update_items WHERE update_id = ?
         ORDER BY sort_order ASC, id ASC`,
      [id]
    );
    res.json({ update: { ...rows[0], items } });
  } catch (err) {
    console.error('update detail error', err);
    res.status(500).json({ error: 'Erro interno.' });
  }
});

// ============ EVENTOS ============
router.get('/events', async (req, res) => {
  try {
    const week = req.query.week || 'current';
    let where = 'active = 1';
    const params = [];

    if (week === 'current') {
      where += ' AND event_date BETWEEN DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) DAY) AND DATE_ADD(DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) DAY), INTERVAL 6 DAY)';
    } else if (week === 'upcoming') {
      where += ' AND event_date >= CURDATE()';
    } else if (week === 'all') {
      // sem filtro
    }

    const [rows] = await db.execute(
      `SELECT id, title, subtitle, description, event_date, start_time, end_time,
              prize_text, prize_amount, type
         FROM wave_events
        WHERE ${where}
        ORDER BY event_date ASC, start_time ASC`,
      params
    );
    res.json({ events: rows });
  } catch (err) {
    console.error('events error', err);
    res.status(500).json({ error: 'Erro ao carregar eventos.' });
  }
});

// ============ LOJA ============
router.get('/products', async (req, res) => {
  try {
    const category = req.query.category;
    const search = req.query.q;
    let where = 'active = 1';
    const params = [];

    if (category) {
      where += ' AND category = ?';
      params.push(category);
    }
    if (search) {
      where += ' AND (name LIKE ? OR description LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    const [rows] = await db.execute(
      `SELECT id, name, description, price, category, image_url, featured, stock
         FROM wave_products
        WHERE ${where}
        ORDER BY featured DESC, created_at DESC`,
      params
    );
    res.json({ products: rows });
  } catch (err) {
    console.error('products error', err);
    res.status(500).json({ error: 'Erro ao carregar produtos.' });
  }
});

// ============ LEADERBOARD ============
router.get('/leaderboard', async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit || '50', 10), 200);
    const search = req.query.q;
    let where = '1=1';
    const params = [];

    if (search) {
      where += ' AND (player_name LIKE ? OR clan LIKE ? OR user_id = ?)';
      params.push(`%${search}%`, `%${search}%`, parseInt(search, 10) || 0);
    }

    const [rows] = await db.execute(
      `SELECT user_id, player_name, clan,
              total_matches, total_wins, total_kills, total_deaths,
              avg_position, final_rating, last_match_at
         FROM wave_leaderboard
        WHERE ${where}
        ORDER BY final_rating DESC, total_wins DESC
        LIMIT ?`,
      [...params, limit]
    );

    const enriched = rows.map((r, idx) => ({
      ...r,
      position: idx + 1,
      win_rate: r.total_matches > 0 ? +(r.total_wins / r.total_matches * 100).toFixed(1) : 0,
      kd: r.total_deaths > 0 ? +(r.total_kills / r.total_deaths).toFixed(2) : r.total_kills,
      kpm: r.total_matches > 0 ? +(r.total_kills / r.total_matches).toFixed(2) : 0,
    }));

    res.json({ leaderboard: enriched });
  } catch (err) {
    console.error('leaderboard error', err);
    res.status(500).json({ error: 'Erro ao carregar leaderboard.' });
  }
});

// ============ RANKING POR ETAPA ============
router.get('/ranking', async (req, res) => {
  try {
    const category = req.query.category || 'ranqueada';
    const stage = req.query.stage || '1';
    const limit = Math.min(parseInt(req.query.limit || '100', 10), 500);

    const [rows] = await db.execute(
      `SELECT user_id, player_name, clan,
              kills, deaths, wins, matches, avg_position, rating
         FROM wave_rankings
        WHERE category = ? AND stage = ?
        ORDER BY rating DESC, wins DESC, kills DESC
        LIMIT ?`,
      [category, stage, limit]
    );

    const ranked = rows.map((r, idx) => ({
      ...r,
      position: idx + 1,
      kd: r.deaths > 0 ? +(r.kills / r.deaths).toFixed(2) : r.kills,
    }));

    res.json({ category, stage, ranking: ranked });
  } catch (err) {
    console.error('ranking error', err);
    res.status(500).json({ error: 'Erro ao carregar ranking.' });
  }
});

module.exports = router;
