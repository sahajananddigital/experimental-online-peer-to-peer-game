import React, { useEffect } from 'react';
import { useQuizStore } from './store/quizStore';
import { peerService } from './services/peer';
import Lobby from './components/shared/Lobby';
import Dashboard from './components/host/Dashboard';
import PlayerView from './components/player/PlayerView';
import { APP_CONFIG } from './config';

function App() {
  const { roomId, isHost } = useQuizStore();

  useEffect(() => {
    peerService.init();

    // Set Document Title
    document.title = APP_CONFIG.APP_NAME;

    // Auto-rejoin for clients if state is persisted
    const { roomId, isHost, name } = useQuizStore.getState();
    if (roomId && !isHost && name) {
      console.log("Restoring connection to host:", roomId);
      peerService.join(roomId, name);
    }
  }, []);

  if (!roomId) {
    return <Lobby />;
  }

  if (isHost) {
    return <Dashboard />;
  }

  return <PlayerView />;
}

export default App;
