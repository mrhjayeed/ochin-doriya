import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useGame } from '../context/GameContext';
import { usePlayer } from '../context/PlayerContext';
import { SERVER_URL, useSocket } from '../context/SocketContext';
import { EntryPage } from '../components/lobby/EntryPage';
import type { RoomPreview } from '../types/game';

export function RoomRedirectPage() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const { isAuthenticated } = usePlayer();
  const { isConnected } = useSocket();
  const { status, joinGameByCode } = useGame();

  const [roomPreview, setRoomPreview] = useState<RoomPreview | null>(null);
  const joinAttemptedRef = useRef(false);

  const normalizedCode = (code ?? '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');

  useEffect(() => {
    if (!normalizedCode) {
      navigate('/', { replace: true });
      return;
    }

    let cancelled = false;
    fetch(`${SERVER_URL}/api/rooms/${encodeURIComponent(normalizedCode)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { room?: RoomPreview } | null) => {
        if (!cancelled && data?.room) {
          setRoomPreview(data.room);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [normalizedCode, navigate]);

  useEffect(() => {
    if (status !== 'lobby') {
      navigate('/', { replace: true });
      return;
    }

    if (isAuthenticated && isConnected && normalizedCode && !joinAttemptedRef.current) {
      joinAttemptedRef.current = true;
      joinGameByCode(normalizedCode);
    }
  }, [isAuthenticated, isConnected, normalizedCode, status, joinGameByCode, navigate]);

  if (!isAuthenticated) {
    return <EntryPage inviteCode={normalizedCode} inviteRoom={roomPreview} />;
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-4 text-center">
      <Loader2 className="w-8 h-8 text-sonar animate-spin" />
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-brass-light">
        Connecting to Voyage {normalizedCode}...
      </p>
      <button
        type="button"
        onClick={() => navigate('/', { replace: true })}
        className="text-xs text-slate-muted hover:text-mist underline cursor-pointer"
      >
        Return to Harbor
      </button>
    </div>
  );
}
