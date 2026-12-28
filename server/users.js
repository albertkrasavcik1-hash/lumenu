import { Router } from 'express';
import { pool } from './db.js';
import { requireAuth } from './middleware/auth.js';

const router = Router();

router.get('/search', requireAuth, async (req, res, next) => {
  try {
    const username = String(req.query.username || '').trim().replace(/^@/, '').toLowerCase();
    if (!/^[a-z0-9_]{3,32}$/.test(username)) {
      return res.status(400).json({ error: 'Введите точный @username (3–32 символа).' });
    }
    const result = await pool.query(
      `SELECT id, username, display_name, avatar_url
       FROM users
       WHERE LOWER(username) = $1 AND id <> $2
       LIMIT 1`,
      [username, req.user.sub],
    );
    return res.json({ user: result.rows[0] || null });
  } catch (error) {
    next(error);
  }
});

export default router;
