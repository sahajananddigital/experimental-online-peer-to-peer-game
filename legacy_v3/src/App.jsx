import React, { useState, useEffect } from 'react';
import { peerService } from './services/PeerService';
import Lobby from './components/Lobby';
import GameCanvas from './components/GameCanvas';
import './App.css';

function App() {
  const [myId, setMyId] = useState(null);
  const [gameState, setGameState] = useState('lobby'); // lobby, game
  const [roomId, setRoomId] = useState(null);
  const [isHost, setIsHost] = useState(false);

  useEffect(() => {
    peerService.init((id) => setMyId(id));
  }, []);

  const handleCreateRoom = () => {
    setIsHost(true);
    setRoomId(myId);
    setGameState('game');
  };

  const handleJoinRoom = (id) => {
    setIsHost(false);
    setRoomId(id);
    peerService.connectToHost(id, (data) => {
      // Initial connection logic if needed
    });
    setGameState('game');
  };

  return (
    <div className="app-container">
      {gameState === 'lobby' && (
        <Lobby myId={myId} onCreate={handleCreateRoom} onJoin={handleJoinRoom} />
      )}
      {gameState === 'game' && (
        <GameCanvas
          myId={myId}
          isHost={isHost}
          roomId={roomId}
          onExit={() => setGameState('lobby')}
        />
      )}
    </div>
  );
}

export default App;
