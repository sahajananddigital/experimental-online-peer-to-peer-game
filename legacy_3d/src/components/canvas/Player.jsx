import React, { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGameStore } from '../../store/gameStore';
import { networkManager } from '../../network/NetworkManager';
import { useControls } from '../../hooks/useControls';
import * as THREE from 'three';

const SPEED = 5;

export function Player({ id, isMe, position = [0, 0.5, 0], color = 'hotpink' }) {
    const ref = useRef();
    const { forward, backward, left, right } = useControls();

    // Smooth position lerping for everyone
    useFrame((state, delta) => {
        if (isMe && ref.current) {
            // Logic: Move based on Input
            const velocity = new THREE.Vector3(0, 0, 0);
            if (forward) velocity.z -= 1;
            if (backward) velocity.z += 1;
            if (left) velocity.x -= 1;
            if (right) velocity.x += 1;

            if (velocity.length() > 0) {
                velocity.normalize().multiplyScalar(SPEED * delta);
                ref.current.position.add(velocity);

                // Broadcast Move (Throttled ideally, but 60fps ok for small tests)
                networkManager.sendMove(ref.current.position.toArray());
            }

            // Camera Follow Logic (Smooth Lerp)
            const camPos = new THREE.Vector3(ref.current.position.x, 10, ref.current.position.z + 10);
            state.camera.position.lerp(camPos, 0.1);
            state.camera.lookAt(ref.current.position);

        } else if (ref.current) {
            // Logic: Lerp to target position (Network Sync)
            // position prop comes from Zustand store updates
            const target = new THREE.Vector3(...position);
            ref.current.position.lerp(target, 0.1); // Smooth transition
        }
    });

    return (
        <mesh ref={ref} position={position}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={2} // Proper Neon Glow
                toneMapped={false}    // Important for Bloom to pop
            />
            {isMe && <pointLight position={[0, 2, 0]} intensity={1} distance={5} color={color} />}
        </mesh>
    );
}
