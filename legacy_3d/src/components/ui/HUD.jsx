import React, { useState } from 'react';
import { useGameStore } from '../../store/gameStore';
import { networkManager } from '../../network/NetworkManager';

export default function HUD() {
    const { myId, phase, isHost, roomId } = useGameStore();
    const [targetRoom, setTargetRoom] = useState('');

    const handleCreate = () => {
        // Just trigger store update, assuming networkManager.init() already gave us an ID
        useGameStore.getState().setRoom(myId, true);
    };

    const handleJoin = () => {
        networkManager.joinGame(targetRoom);
    };

    if (phase === 'playing') {
        return (
            <div className="absolute top-0 left-0 p-4 w-full flex justify-between pointer-events-none">
                <div className="glass-panel p-4 pointer-events-auto">
                    <h2 className="neon-text text-xl font-bold mb-2">NEON TAG 3D</h2>
                    <div className="text-sm text-neonBlue">ROOM: {roomId}</div>
                    <div className="text-xs text-gray-400 mt-1">ID: {myId}</div>
                </div>

                <div className="glass-panel p-4 pointer-events-auto">
                    <div className="text-neonPink font-bold">CONTROLS</div>
                    <div className="text-sm">WASD to Move</div>
                    <div className="text-sm">Mouse to Rotate Cam</div>
                </div>
            </div>
        );
    }

    // Lobby
    return (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-10">
            <div className="glass-panel p-8 w-96 text-center">
                <h1 className="text-4xl neon-text mb-6">NEON VERSE</h1>
                <div className="mb-4 text-xs text-gray-500">My ID: {myId || 'Connecting...'}</div>

                <button
                    onClick={handleCreate}
                    disabled={!myId}
                    className="w-full bg-neonBlue/20 hover:bg-neonBlue/40 text-neonBlue border border-neonBlue py-2 px-4 rounded mb-4 transition"
                >
                    HOST GAME
                </button>

                <div className="text-white mb-4">- OR -</div>

                <div className="flex gap-2">
                    <input
                        className="bg-gray-900 border border-gray-700 text-white p-2 rounded flex-1"
                        placeholder="Room ID"
                        value={targetRoom}
                        onChange={e => setTargetRoom(e.target.value)}
                    />
                    <button
                        onClick={handleJoin}
                        className="bg-neonPink/20 hover:bg-neonPink/40 text-neonPink border border-neonPink py-2 px-4 rounded transition"
                    >
                        JOIN
                    </button>
                </div>
            </div>
        </div>
    );
}
