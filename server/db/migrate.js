import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { pool } from '../db.js';

if (!pool) {
  console.error('DATABASE_URL is not configured. Copy .env.example to .env and set it first.');
  process.exit(1);
}

try {
  const schema = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
  await pool.query(schema);
  console.log('LUMEN database schema applied successfully.');
} catch (error) {
  console.error('Database migration failed:', error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
