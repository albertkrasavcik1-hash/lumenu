import jwt from 'jsonwebtoken';

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const match = header.match(/^Bearer\\s+(.+)$/i);
  if (!match) return res.status(401).json({ error: 'Требуется вход в аккаунт.' });

  try {
    req.user = jwt.verify(match[1], process.env.JWT_SECRET, {
      issuer: 'lumen-server',
      audience: 'lumen-app',
    });
    next();
  } catch {
    return res.status(401).json({ error: 'Сессия истекла. Войдите снова.' });
  }
}
