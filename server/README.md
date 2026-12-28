# LUMEN backend

This folder contains the first backend scaffold for LUMEN.

## Current endpoints

- `GET /health` — confirms that the API process is running.
- Socket.IO connection — confirms that a client can establish a realtime connection.

## Important

This is only the connection foundation. It does not yet provide accounts, authentication,
message storage, private chat authorization, or file uploads. Do not treat it as a
production messenger or expose private user data through it.

## Run locally

1. Install Node.js 22 or newer.
2. Run `npm install` in this folder.
3. Copy `.env.example` to `.env` and configure trusted origins.
4. Run `npm start`.

The server listens on port 3001 by default.
