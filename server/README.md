# LUMEN backend

Initial Node.js API and PostgreSQL foundation for LUMEN.

## API

- `GET /health` — reports API and database connection status.
- `POST /api/auth/register` — creates an account.
- `POST /api/auth/login` — signs in and returns a short-lived access token (7 days).
- `GET /api/auth/me` — returns the signed-in account (Bearer token required).
- `GET /api/users/search?username=name` — finds an exact username (Bearer token required).
- Socket.IO connection — basic realtime transport handshake.

Registration JSON:
```json
{
  "username": "alex_123",
  "displayName": "Alex",
  "password": "use-a-long-unique-password"
}
```

Login JSON:
```json
{
  "username": "alex_123",
  "password": "use-the-same-password"
}
```

Passwords are hashed with bcrypt before storage. Authentication requests are rate-limited.
Database queries use parameters. Never send a password or JWT secret in a public issue,
commit, screenshot, or chat.

## Database

The initial schema is in `db/schema.sql`. Apply it to a new PostgreSQL database
before using registration or login.

## Configuration

Copy `.env.example` to `.env` and set:

- `DATABASE_URL` — private PostgreSQL connection string.
- `JWT_SECRET` — random secret of at least 32 characters.
- `DATABASE_SSL=true` only if the database provider requires TLS.
- `ALLOWED_ORIGINS` — exact trusted web origins, comma-separated.

Keep `.env` out of Git. Do not commit credentials.

## Run locally

Requires Node.js 22 or newer.

```sh
npm install
npm start
```

The server listens on port 3001 by default.

## Current limitations

This is an early backend scaffold. Account endpoints are implemented but cannot work until
a PostgreSQL database and server secrets are configured. Messaging endpoints, authorization
for conversation membership, media uploads, push notifications, and production deployment
are not implemented yet. Do not expose this service as a production messenger yet.
