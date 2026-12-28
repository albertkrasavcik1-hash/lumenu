import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { checkDatabase } from './db.js';
import authRoutes from './auth.js';
import userRoutes from './users.js';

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

io.on('connection', (socket) => {
  socket.emit('server:ready', {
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
