import pg from 'pg';
import { env } from '../config/env.js';

const { Pool } = pg;

const shouldUseSsl =
  env.DATABASE_URL.includes('supabase.co') ||
  env.DATABASE_URL.includes('render.com') ||
  env.DATABASE_URL.includes('railway.app') ||
  env.DATABASE_URL.includes('neon.tech') ||
  env.DATABASE_URL.includes('sslmode=require');

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  ...(shouldUseSsl ? { ssl: { rejectUnauthorized: false } } : {}),
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle PostgreSQL client:', err);
});
