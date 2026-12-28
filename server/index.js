import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { checkDatabase } from './db.js';
import authRoutes from './auth.js';
import userRoutes from './users.js';
import chatRoutes from './chats.js';
import jwt from 'jsonwebtoken';
import { pool } from './db.js';

const app = express();
const httpServer = createServer(app);
const port = Number(process.env.PORT || 3001);
const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin: allowedOrigins.length ? allowedOrigins : false,
  methods: ['GET', 'POST'],
}));
app.use(express.json({ limit: '1mb' }));
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/chats', chatRoutes);

app.get('/health', async (_req, res) => {
  const database = await checkDatabase();
  res.json({
    ok: true,
    service: 'LUMEN',
    status: 'server-online',
    database,
  });
});

const io = new Server(httpServer, {
  cors: {
    origin: allowedOrigins.length ? allowedOrigins : false,
    methods: ['GET', 'POST'],
  },
});

io.use((socket, next) => {\n  try {\n    const token = socket.handshake.auth?.token;\n    if (!token || !process.env.JWT_SECRET) return next(new Error('Требуется вход в LUMEN.'));\n    socket.user = jwt.verify(token, process.env.JWT_SECRET, { issuer: 'lumen-server', audience: 'lumen-app' });\n    next();\n  } catch { next(new Error('Недействительная сессия.')); }\n});\n\nio.on('connection', (socket) => {
  socket.on('chat:join', async (conversationId, callback) => {\n    try {\n      const member = await pool?.query('SELECT 1 FROM conversation_members WHERE conversation_id=$1 AND user_id=$2', [conversationId, socket.user.sub]);\n      if (!member?.rowCount) return callback?.({ ok:false, error:'Нет доступа к чату.' });\n      socket.join('chat:' + conversationId); callback?.({ ok:true });\n    } catch { callback?.({ ok:false, error:'Ошибка сервера.' }); }\n  });\n  socket.on('call:signal', async (data, callback) => {\n    try {\n      const { conversationId, kind } = data || {};\n      if (!conversationId || !['offer','answer','ice-candidate','hangup'].includes(kind)) return callback?.({ok:false});\n      const member = await pool?.query('SELECT 1 FROM conversation_members WHERE conversation_id=$1 AND user_id=$2', [conversationId, socket.user.sub]);\n      if (!member?.rowCount) return callback?.({ok:false});\n      socket.to('chat:' + conversationId).emit('call:signal', { conversationId, kind, payload:data.payload ?? null, from:socket.user.sub });\n      callback?.({ok:true});\n    } catch { callback?.({ok:false}); }\n  });\n  socket.emit('server:ready', {
    service: 'LUMEN',
    connected: true,
  });
});

app.use((error, _req, res, _next) => {
  console.error('LUMEN request failed:', error.message);
  res.status(500).json({ error: 'Внутренняя ошибка сервера.' });
});

httpServer.listen(port, '0.0.0.0', () => {
  console.log(`LUMEN server listening on port ${port}`);
});
