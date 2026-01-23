import React, { useEffect, useRef, useState } from 'react';
import { peerService } from '../services/PeerService';
import { audioService } from '../services/AudioService';
import { updatePhysics, CONFIG } from '../game/physics';
import { drawGame } from '../game/renderer';

function GameCanvas({ myId, isHost, roomId }) {
    const canvasRef = useRef(null);
    const [players, setPlayers] = useState({});
    const [scores, setScores] = useState({});

    // Game State Refs (Mutable for loop performance)
    const stateRef = useRef({
        players: {},
        powerups: [],
        lastTagTime: 0,
        isHost: isHost
    });

    const inputsRef = useRef({});

    useEffect(() => {
        // Canvas Scaling Logic
        const handleResize = () => {
            const cvs = canvasRef.current;
            if (!cvs) return;

            // Internal Resolution
            cvs.width = CONFIG.canvasWidth;
            cvs.height = CONFIG.canvasHeight;

            // CSS Scaling
            const scale = Math.min(window.innerWidth / CONFIG.canvasWidth, window.innerHeight / CONFIG.canvasHeight);
            cvs.style.width = `${CONFIG.canvasWidth * scale}px`;
            cvs.style.height = `${CONFIG.canvasHeight * scale}px`;
            cvs.style.position = 'absolute';
            cvs.style.left = `${(window.innerWidth - CONFIG.canvasWidth * scale) / 2}px`;
            cvs.style.top = `${(window.innerHeight - CONFIG.canvasHeight * scale) / 2}px`;
        };
        window.addEventListener('resize', handleResize);
        handleResize();

        // Input Listeners
        const handleKey = (e, isDown) => {
            const k = e.key;
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd'].includes(k)) {
                // Send input to host
                if (isHost) {
                    inputsRef.current[myId] = { ...inputsRef.current[myId], [k]: isDown };
                } else {
                    peerService.sendToHost({ type: 'input', key: k, isDown });
                }
            }
        };
        window.addEventListener('keydown', (e) => handleKey(e, true));
        window.addEventListener('keyup', (e) => handleKey(e, false));

        // Networking Setup
        if (isHost) {
            // Init Host State (me)
            stateRef.current.players[myId] = {
                x: 100, y: 100, color: '#00f3ff', isIt: true, id: myId
            };

            peerService.callbacks.onData = (data, conn) => {
                if (data.type === 'join') {
                    // Add Player
                    stateRef.current.players[data.id] = {
                        x: Math.random() * 700, y: Math.random() * 500,
                        color: '#bc13fe', isIt: false, id: data.id
                    };
                    // Sync Back
                    conn.send({ type: 'init', state: stateRef.current });
                }
                if (data.type === 'input') {
                    inputsRef.current[data.id] = { ...inputsRef.current[data.id], [data.key]: data.isDown };
                }
            };
        } else {
            // Client Listener
            peerService.callbacks.onData = (data) => {
                if (data.type === 'state') {
                    stateRef.current = data.state;
                    setPlayers(data.state.players); // Trigger React render for Scoreboard
                }
            };
        }

        // Game Loop
        let animationId;
        const loop = () => {
            if (isHost) {
                // Run Physics
                const newState = updatePhysics(stateRef.current, inputsRef.current);
                stateRef.current = newState;

                // Broadcast
                peerService.broadcast({ type: 'state', state: newState });
                setPlayers(newState.players); // Local React update
            }

            // Render
            const ctx = canvasRef.current?.getContext('2d');
            if (ctx) drawGame(ctx, stateRef.current, myId);

            animationId = requestAnimationFrame(loop);
        };
        animationId = requestAnimationFrame(loop);

        return () => {
            cancelAnimationFrame(animationId);
            window.removeEventListener('resize', handleResize);
            window.removeEventListener('keydown', handleKey); // fix listener typo
            window.removeEventListener('keyup', handleKey);
        };

    }, [myId, isHost]);

    const [musicOn, setMusicOn] = useState(false);
    const toggleMusic = () => {
        const state = audioService.toggle();
        setMusicOn(state);
    };

    return (
        <>
            <canvas ref={canvasRef} style={{ background: 'black' }} />

            {/* HUD Layer */}
            <div style={{
                position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
                pointerEvents: 'none', padding: '20px', boxSizing: 'border-box',
                display: 'flex', flexDirection: 'column', justifyContent: 'space-between'
            }}>

                {/* Top Bar */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', pointerEvents: 'auto' }}>
                    <div className="panel" style={{ padding: '10px', background: 'rgba(0,0,0,0.7)', border: '1px solid #00f3ff' }}>
                        <div style={{ color: '#00f3ff', marginBottom: '5px' }}>Room: {roomId || '...'}</div>
                        <button className="btn secondary small" onClick={() => navigator.clipboard.writeText(roomId)}>
                            Copy ID
                        </button>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                        <button
                            className={`btn small ${musicOn ? 'primary' : 'secondary'}`}
                            onClick={toggleMusic}
                            style={{ marginBottom: '10px', display: 'block', marginLeft: 'auto' }}
                        >
                            {musicOn ? '🎵 ON' : '🎵 OFF'}
                        </button>

                        <div className="scoreboard" style={{ background: 'rgba(0,0,0,0.7)', padding: '10px', borderRadius: '10px' }}>
                            <h3 style={{ margin: '0 0 5px 0', borderBottom: '1px solid #555' }}>Leaderboard</h3>
                            {Object.values(players).sort((a, b) => (b.score || 0) - (a.score || 0)).map(p => (
                                <div key={p.id} style={{ color: p.isIt ? '#ff0055' : '#00f3ff', fontWeight: 'bold' }}>
                                    {p.id === myId ? 'YOU' : p.id.substring(0, 4)}: {p.score || 0}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Bottom Bar (Exit) */}
                <div style={{ pointerEvents: 'auto' }}>
                    {/* Placeholder for future controls or chat */}
                </div>
            </div>
        </>
    );
}

export default GameCanvas;
