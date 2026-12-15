import { Router } from 'express';
import { getRoomPreviewByCode } from '../repositories/gameRepository.js';
import { getLeaderboard } from '../repositories/playerRepository.js';
import { normalizeRoomCode } from '../domain/validators.js';

export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.json({
    status: 'OK',
    service: 'ochin-doriya',
    timestamp: new Date().toISOString(),
  });
});

apiRouter.get('/api/leaderboard', async (_req, res) => {
  try {
    const leaders = await getLeaderboard(20);
    res.json({ leaderboard: leaders });
  } catch (err) {
    console.error('Error fetching leaderboard API:', err);
    res.status(500).json({ error: 'Failed to load leaderboard.' });
  }
});

apiRouter.get('/api/rooms/:code', async (req, res) => {
  const code = normalizeRoomCode(req.params.code);
  if (!code) {
    res.status(400).json({ error: 'Invalid room code format.' });
    return;
  }

  try {
    const room = await getRoomPreviewByCode(code);
    if (!room) {
      res.status(404).json({ error: 'Voyage not found for that room code.' });
      return;
    }
    res.json({ room });
  } catch (err) {
    console.error('Error fetching room preview:', err);
    res.status(500).json({ error: 'Failed to look up voyage.' });
  }
});
