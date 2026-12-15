import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { GamePage } from './components/game/GamePage';
import { EntryPage } from './components/lobby/EntryPage';
import { LobbyPage } from './components/lobby/LobbyPage';
import { ToastContainer } from './components/ui/ToastContainer';
import { GameProvider, useGame } from './context/GameContext';
import { PlayerProvider, usePlayer } from './context/PlayerContext';
import { SocketProvider } from './context/SocketContext';
import { SoundProvider } from './context/SoundContext';
import { ToastProvider } from './context/ToastContext';
import { RoomRedirectPage } from './pages/RoomRedirectPage';

function HomeView() {
  const { isAuthenticated } = usePlayer();
  const { status } = useGame();

  if (!isAuthenticated) {
    return <EntryPage />;
  }

  if (status === 'lobby') {
    return <LobbyPage />;
  }

  return <GamePage />;
}

export default function App() {
  return (
    <BrowserRouter>
      <SocketProvider>
        <ToastProvider>
          <SoundProvider>
            <PlayerProvider>
              <GameProvider>
                <ToastContainer />
                <Routes>
                  <Route path="/" element={<HomeView />} />
                  <Route path="/room/:code" element={<RoomRedirectPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </GameProvider>
            </PlayerProvider>
          </SoundProvider>
        </ToastProvider>
      </SocketProvider>
    </BrowserRouter>
  );
}
