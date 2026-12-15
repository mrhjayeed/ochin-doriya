import { createServer } from 'node:http';
import cors from 'cors';
import express from 'express';
import { Server } from 'socket.io';
import { env } from './config/env.js';
import { runMigrations } from './db/migrate.js';
import { pool } from './db/pool.js';
import { apiRouter } from './routes/api.js';
import { registerSocketHandlers } from './socket/registerSocketHandlers.js';
import type { ClientToServerEvents, ServerToClientEvents } from './types/socket.js';

const app = express();

app.use(
  cors({
    origin: env.CLIENT_URL,
    methods: ['GET', 'POST'],
    credentials: true,
  }),
);
app.use(express.json({ limit: '64kb' }));
app.use(apiRouter);

const httpServer = createServer(app);

const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
  cors: {
    origin: env.CLIENT_URL,
    methods: ['GET', 'POST'],
    credentials: true,
  },
  pingTimeout: 60_000,
  pingInterval: 25_000,
});

registerSocketHandlers(io);

async function bootstrap(): Promise<void> {
  try {
    await runMigrations();
    console.log('Database schema verified.');
  } catch (err) {
    console.error('Warning: automatic migration check failed:', err);
  }

  httpServer.listen(env.PORT, () => {
    console.log('=================================================');
    console.log(' Ochin Doriya — The Unknown Sea Server Running');
    console.log(` Port: ${env.PORT}`);
    console.log(` Client URL: ${env.CLIENT_URL}`);
    console.log('=================================================');
  });
}

void bootstrap();

function shutdown(signal: string): void {
  console.log(`${signal} received: shutting down gracefully`);
  httpServer.close(() => {
    void pool.end().finally(() => {
      process.exit(0);
    });
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
