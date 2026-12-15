import dotenv from 'dotenv';

dotenv.config();

const rawClientUrl = process.env.CLIENT_URL || 'http://localhost:5173';

export const env = {
  DATABASE_URL: process.env.DATABASE_URL || '',
  PORT: Number.parseInt(process.env.PORT || '3001', 10) || 3001,
  CLIENT_URL: rawClientUrl.replace(/\/+$/, ''),
  NODE_ENV: process.env.NODE_ENV || 'development',
} as const;
