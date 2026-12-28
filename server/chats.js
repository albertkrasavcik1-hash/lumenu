import { Router } from 'express';
import { pool } from './db.js';
import { requireAuth } from './middleware/auth.js';
const router = Router();
router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const result = await pool.query(`SELECT c.id, c.kind, c.title, c.created_at,
      u.id AS peer_id, u.username AS peer_username, u.display_name AS peer_display_name,
      u.avatar_url AS peer_avatar, m.body AS last_message, m.message_type AS last_message_type,
      m.created_at AS last_message_at
      FROM conversation_members mine
      JOIN conversations c ON c.id = mine.conversation_id
      LEFT JOIN conversation_members peer ON peer.conversation_id = c.id AND peer.user_id <> $1
      LEFT JOIN users u ON u.id = peer.user_id
      LEFT JOIN LATERAL (SELECT body, message_type, created_at FROM messages
        WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1) m ON TRUE
      WHERE mine.user_id = $1 ORDER BY COALESCE(m.created_at, c.created_at) DESC`, [req.user.sub]);
    res.json({ conversations: result.rows });
  } catch (error) { next(error); }
});

router.post('/direct', async (req, res, next) => {
  const peerId = String(req.body?.userId || '');
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(peerId) || peerId === req.user.sub)
    return res.status(400).json({ error: 'Некорректный пользователь.' });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const peer = await client.query('SELECT id FROM users WHERE id = $1', [peerId]);
    if (!peer.rowCount) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Пользователь не найден.' }); }
    const existing = await client.query(`SELECT c.id FROM conversations c
      JOIN conversation_members a ON a.conversation_id=c.id AND a.user_id=$1
      JOIN conversation_members b ON b.conversation_id=c.id AND b.user_id=$2
      WHERE c.kind='direct' AND (SELECT COUNT(*) FROM conversation_members x WHERE x.conversation_id=c.id)=2 LIMIT 1`,
      [req.user.sub, peerId]);
    let conversationId = existing.rows[0]?.id;
    if (!conversationId) {
      const created = await client.query("INSERT INTO conversations (kind) VALUES ('direct') RETURNING id");
      conversationId = created.rows[0].id;
      await client.query('INSERT INTO conversation_members (conversation_id,user_id) VALUES ($1,$2),($1,$3)',
        [conversationId, req.user.sub, peerId]);
    }
    await client.query('COMMIT');
    res.status(existing.rowCount ? 200 : 201).json({ conversationId });
  } catch (error) { await client.query('ROLLBACK'); next(error); }
  finally { client.release(); }
});

router.get('/:id/messages', async (req, res, next) => {
  try {
    const member = await pool.query('SELECT 1 FROM conversation_members WHERE conversation_id=$1 AND user_id=$2',
      [req.params.id, req.user.sub]);
    if (!member.rowCount) return res.status(404).json({ error: 'Чат не найден.' });
    const result = await pool.query(`SELECT m.id,m.body,m.message_type,m.created_at,m.sender_id,
      u.username AS sender_username,u.display_name AS sender_display_name
      FROM messages m JOIN users u ON u.id=m.sender_id WHERE m.conversation_id=$1
      ORDER BY m.created_at DESC LIMIT 100`, [req.params.id]);
    res.json({ messages: result.rows.reverse() });
  } catch (error) { next(error); }
});

router.post('/:id/messages', async (req, res, next) => {
  try {
    const body = typeof req.body?.body === 'string' ? req.body.body.trim() : '';
    if (!body || body.length > 10000) return res.status(400).json({ error: 'Сообщение должно содержать от 1 до 10000 символов.' });
    const type = ['text','audio','image'].includes(req.body?.type) ? req.body.type : 'text';
    const result = await pool.query(`INSERT INTO messages (conversation_id,sender_id,body,message_type)
      SELECT $1,$2,$3,$4 WHERE EXISTS
      (SELECT 1 FROM conversation_members WHERE conversation_id=$1 AND user_id=$2)
      RETURNING id,conversation_id,sender_id,body,message_type,created_at`,
      [req.params.id, req.user.sub, body, type]);
    if (!result.rowCount) return res.status(404).json({ error: 'Чат не найден.' });
    res.status(201).json({ message: result.rows[0] });
  } catch (error) { next(error); }
});
export default router;
