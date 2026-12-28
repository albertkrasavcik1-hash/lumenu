import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { pool } from './db.js';

const router = Router();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Слишком много попыток. Попробуйте позже.' },
});

function requireDatabase(_req, res, next) {
  if (!pool) return res.status(503).json({ error: 'База данных пока не подключена.' });
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    return res.status(503).json({ error: 'Сервер ещё не настроен.' });
  }
  next();
}

function createToken(user) {
  return jwt.sign(
    { username: user.username },
    process.env.JWT_SECRET,
    { subject: user.id, expiresIn: '7d', issuer: 'lumen-server', audience: 'lumen-app' },
  );
}

router.post('/register', authLimiter, requireDatabase, async (req, res, next) => {
  try {
    const username = String(req.body?.username || '').trim().replace(/^@/, '').toLowerCase();
    const displayName = String(req.body?.displayName || '').trim();
    const password = String(req.body?.password || '');

    if (!/^[a-z0-9_]{3,32}$/.test(username)) {
      return res.status(400).json({ error: 'Имя пользователя: 3–32 символа, латинские буквы, цифры и _.' });
    }
    if (displayName.length < 1 || displayName.length > 64) {
      return res.status(400).json({ error: 'Имя должно содержать от 1 до 64 символов.' });
    }
    if (password.length < 10 || Buffer.byteLength(password, 'utf8') > 72) {
      return res.status(400).json({ error: 'Пароль должен содержать от 10 до 72 байт.' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const result = await pool.query(
      `INSERT INTO users (username, display_name, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, username, display_name, avatar_url, created_at`,
      [username, displayName, passwordHash],
    );
    const user = result.rows[0];
    return res.status(201).json({ user, token: createToken(user) });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ error: 'Это имя пользователя уже занято.' });
    }
    next(error);
  }
});

router.post('/login', authLimiter, requireDatabase, async (req, res, next) => {
  try {
    const username = String(req.body?.username || '').trim().replace(/^@/, '').toLowerCase();
    const password = String(req.body?.password || '');
    if (!/^[a-z0-9_]{3,32}$/.test(username) || !password || Buffer.byteLength(password, 'utf8') > 72) {
      return res.status(400).json({ error: 'Проверьте имя пользователя и пароль.' });
    }

    const result = await pool.query(
      `SELECT id, username, display_name, avatar_url, created_at, password_hash
       FROM users WHERE LOWER(username) = $1 LIMIT 1`,
      [username],
    );
    const user = result.rows[0];
    const valid = user ? await bcrypt.compare(password, user.password_hash) : false;
    if (!valid) return res.status(401).json({ error: 'Неверное имя пользователя или пароль.' });

    delete user.password_hash;
    return res.json({ user, token: createToken(user) });
  } catch (error) {
    next(error);
  }
});


router.get('/me', requireDatabase, async (req, res, next) => {
  try {
    const header = req.headers.authorization || '';
    const match = header.match(/^Bearer\s+(.+)$/i);
    if (!match) return res.status(401).json({ error: 'Требуется вход в аккаунт.' });

    let payload;
    try {
      payload = jwt.verify(match[1], process.env.JWT_SECRET, {
        issuer: 'lumen-server',
        audience: 'lumen-app',
      });
    } catch {
      return res.status(401).json({ error: 'Сессия истекла. Войдите снова.' });
    }

    const result = await pool.query(
      'SELECT id, username, display_name, avatar_url, created_at FROM users WHERE id = $1 LIMIT 1',
      [payload.sub],
    );
    if (!result.rows[0]) return res.status(401).json({ error: 'Аккаунт не найден.' });
    return res.json({ user: result.rows[0] });
  } catch (error) {
    next(error);
  }
});


export default router;
