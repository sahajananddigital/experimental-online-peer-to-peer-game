import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment, Grid } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import { useGameStore } from '../../store/gameStore';
import { Player } from './Player';

export default function GameScene() {
    const players = useGameStore((state) => state.players);
    const myId = useGameStore((state) => state.myId);

    return (
        <div style={{ width: '100vw', height: '100vh', background: '#050510' }}>
            <Canvas camera={{ position: [0, 10, 10], fov: 50 }}>
                {/* Lights */}
                <ambientLight intensity={0.5} />
                <spotLight position={[10, 10, 10]} angle={0.15} penumbra={1} />

                {/* Environment / Floor */}
                <Grid
                    infiniteGrid
                    cellSize={1}
                    sectionSize={3}
                    fadeDistance={30}
                    sectionColor="#00f3ff"
                    cellColor="#1a1a40"
                />

                {/* Players */}
                {Object.entries(players).map(([id, p]) => (
                    <Player
                        key={id}
                        id={id}
                        isMe={id === myId}
                        position={p.position}
                        color={p.color}
                    />
                ))}

                {/* Controls */}
                {/* Controls - Removed for Follow Cam */}
                {/* <OrbitControls makeDefault /> */}

                {/* Post Processing */}
                <EffectComposer disableNormalPass>
                    <Bloom luminanceThreshold={1} mipmapBlur intensity={1.5} />
                </EffectComposer>
            </Canvas>
        </div>
    );
}
