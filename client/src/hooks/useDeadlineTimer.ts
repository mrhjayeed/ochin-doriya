import { useEffect, useState } from 'react';

/**
 * Drift-free countdown synced to a server epoch deadline (ms).
 */
export function useDeadlineTimer(deadlineMs: number | null): number | null {
  const [now, setNow] = useState<number>(() => Date.now());

  useEffect(() => {
    if (!deadlineMs) return;

    const interval = window.setInterval(() => {
      setNow(Date.now());
    }, 250);

    return () => window.clearInterval(interval);
  }, [deadlineMs]);

  if (!deadlineMs) return null;
  return Math.max(0, Math.ceil((deadlineMs - now) / 1000));
}
