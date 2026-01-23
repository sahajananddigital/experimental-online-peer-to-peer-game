import React, { useEffect } from 'react';
import GameScene from './components/canvas/GameScene';
import HUD from './components/ui/HUD';
import { networkManager } from './network/NetworkManager';

function App() {
  useEffect(() => {
    networkManager.init();
  }, []);

  return (
    <div className="relative w-full h-screen overflow-hidden">
      <GameScene />
      <HUD />
    </div>
  );
}

export default App;
