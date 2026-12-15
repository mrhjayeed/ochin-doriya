import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type {
  LeaderboardEntry,
  OpenSessionSummary,
  PlayerStatsSummary,
} from '../types/game';
import { useSocket } from './SocketContext';
import { useToast } from './ToastContext';

const STORAGE_NAME_KEY = 'ochin_doriya_player_name';
const STORAGE_ID_KEY = 'ochin_doriya_player_id';
const STORAGE_TOKEN_KEY = 'ochin_doriya_session_token';
const LEGACY_NAME_KEY = 'battleship_player_name';
const LEGACY_ID_KEY = 'battleship_player_id';

interface PlayerContextValue {
  playerName: string;
  playerId: number | null;
  sessionToken: string | null;
  myStats: PlayerStatsSummary | null;
  isAuthenticated: boolean;
  isAuthenticating: boolean;
  leaderboard: LeaderboardEntry[];
  activePlayers: number;
  sessions: OpenSessionSummary[];
  login: (baseName: string) => void;
  logout: () => void;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

export function PlayerProvider({ children }: { children: ReactNode }) {
  const { socket, isConnected } = useSocket();
  const { pushToast } = useToast();

  const [playerName, setPlayerName] = useState<string>(
    () =>
      localStorage.getItem(STORAGE_NAME_KEY) ||
      localStorage.getItem(LEGACY_NAME_KEY) ||
      '',
  );
  const [playerId, setPlayerId] = useState<number | null>(() => {
    const raw =
      localStorage.getItem(STORAGE_ID_KEY) || localStorage.getItem(LEGACY_ID_KEY);
    const parsed = raw ? Number.parseInt(raw, 10) : NaN;
    return Number.isFinite(parsed) ? parsed : null;
  });
  const [sessionToken, setSessionToken] = useState<string | null>(
    () => localStorage.getItem(STORAGE_TOKEN_KEY) || null,
  );
  const [myStats, setMyStats] = useState<PlayerStatsSummary | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [activePlayers, setActivePlayers] = useState(0);
  const [sessions, setSessions] = useState<OpenSessionSummary[]>([]);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const pendingLoginNameRef = useRef('');

  const login = useCallback(
    (baseName: string) => {
      setIsAuthenticating(true);
      if (!socket || !isConnected) {
        pendingLoginNameRef.current = baseName;
        return;
      }
      socket.emit('join-lobby', {
        playerName: baseName,
        playerId,
        sessionToken,
      });
    },
    [socket, isConnected, playerId, sessionToken],
  );

  const logout = useCallback(() => {
    if (socket && isConnected) {
      socket.emit('logout');
    }
    localStorage.removeItem(STORAGE_NAME_KEY);
    localStorage.removeItem(STORAGE_ID_KEY);
    localStorage.removeItem(STORAGE_TOKEN_KEY);
    localStorage.removeItem(LEGACY_NAME_KEY);
    localStorage.removeItem(LEGACY_ID_KEY);
    localStorage.removeItem('ochin_doriya_active_game_id');
    localStorage.removeItem('battleship_active_game_id');
    setPlayerName('');
    setPlayerId(null);
    setSessionToken(null);
    setMyStats(null);
  }, [socket, isConnected]);

  useEffect(() => {
    if (!socket || !isConnected) return;

    if (pendingLoginNameRef.current) {
      const queuedName = pendingLoginNameRef.current;
      pendingLoginNameRef.current = '';
      socket.emit('join-lobby', {
        playerName: queuedName,
        playerId,
        sessionToken,
      });
    } else if (playerName) {
      socket.emit('join-lobby', {
        playerName,
        playerId,
        sessionToken,
      });
    }

    const handleNameAssigned = ({
      finalName,
      playerId: assignedId,
      sessionToken: assignedToken,
      stats,
    }: {
      finalName: string;
      playerId: number;
      sessionToken: string;
      stats: PlayerStatsSummary;
    }) => {
      setPlayerName(finalName);
      setPlayerId(assignedId);
      setSessionToken(assignedToken);
      setMyStats(stats);
      localStorage.setItem(STORAGE_NAME_KEY, finalName);
      localStorage.setItem(STORAGE_ID_KEY, assignedId.toString());
      localStorage.setItem(STORAGE_TOKEN_KEY, assignedToken);
      localStorage.removeItem(LEGACY_NAME_KEY);
      localStorage.removeItem(LEGACY_ID_KEY);
      setIsAuthenticating(false);
    };

    const handleStatsUpdate = (stats: PlayerStatsSummary) => {
      setMyStats(stats);
    };

    const handleLeaderboard = (data: LeaderboardEntry[]) => {
      setLeaderboard(data);
    };

    const handleLobbyUpdate = ({
      sessions: openSessions,
      activePlayers: count,
    }: {
      sessions: OpenSessionSummary[];
      activePlayers: number;
    }) => {
      setSessions(openSessions);
      setActivePlayers(count);
    };

    const handleErrorMsg = (msg: string) => {
      setIsAuthenticating(false);
      pushToast(msg, 'danger');
    };

    socket.on('name-assigned', handleNameAssigned);
    socket.on('player-stats-update', handleStatsUpdate);
    socket.on('leaderboard-update', handleLeaderboard);
    socket.on('lobby-update', handleLobbyUpdate);
    socket.on('error-msg', handleErrorMsg);

    return () => {
      socket.off('name-assigned', handleNameAssigned);
      socket.off('player-stats-update', handleStatsUpdate);
      socket.off('leaderboard-update', handleLeaderboard);
      socket.off('lobby-update', handleLobbyUpdate);
      socket.off('error-msg', handleErrorMsg);
    };
  }, [socket, isConnected, playerName, playerId, sessionToken, pushToast]);

  const isAuthenticated = Boolean(playerName && playerId && sessionToken);

  return (
    <PlayerContext.Provider
      value={{
        playerName,
        playerId,
        sessionToken,
        myStats,
        isAuthenticated,
        isAuthenticating,
        leaderboard,
        activePlayers,
        sessions,
        login,
        logout,
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
}

export function usePlayer(): PlayerContextValue {
  const context = useContext(PlayerContext);
  if (!context) {
    throw new Error('usePlayer must be used within a PlayerProvider');
  }
  return context;
}
