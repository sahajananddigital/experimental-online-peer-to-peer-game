export const CONFIG = {
    canvasWidth: 800, // Logical width (will scale)
    canvasHeight: 600, // Logical height
    playerRadius: 20,
    playerSpeed: 6,
    tagCooldown: 2000,
    powerupRadius: 15,
    powerupDuration: 5000,
    speedBoostMult: 1.5
};

export function updatePhysics(gameState, inputs) {
    if (!gameState.isHost) return gameState;

    const players = { ...gameState.players };
    const powerups = [...gameState.powerups];
    let events = [];

    // Apply Inputs & Move
    Object.keys(players).forEach(id => {
        const p = players[id];
        const keyState = inputs[id] || {};

        let vx = 0;
        let vy = 0;
        const speed = CONFIG.playerSpeed * (p.speedMult || 1);

        if (keyState['ArrowUp'] || keyState['w']) vy = -speed;
        if (keyState['ArrowDown'] || keyState['s']) vy = speed;
        if (keyState['ArrowLeft'] || keyState['a']) vx = -speed;
        if (keyState['ArrowRight'] || keyState['d']) vx = speed;

        p.x = Math.max(CONFIG.playerRadius, Math.min(CONFIG.canvasWidth - CONFIG.playerRadius, p.x + vx));
        p.y = Math.max(CONFIG.playerRadius, Math.min(CONFIG.canvasHeight - CONFIG.playerRadius, p.y + vy));
    });

    // Check Collisions (Tag)
    const ids = Object.keys(players);
    for (let i = 0; i < ids.length; i++) {
        for (let j = i + 1; j < ids.length; j++) {
            const p1 = players[ids[i]];
            const p2 = players[ids[j]];
            const dx = p1.x - p2.x;
            const dy = p1.y - p2.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < CONFIG.playerRadius * 2) {
                // TAG LOGIC HERE (Simplified for brevity)
                const now = Date.now();
                if (p1.isIt !== p2.isIt && (now - (gameState.lastTagTime || 0) > CONFIG.tagCooldown)) {
                    // Swap Roles Logic would modify state
                    if (p1.isIt) { p1.isIt = false; p2.isIt = true; }
                    else { p1.isIt = true; p2.isIt = false; }
                    gameState.lastTagTime = now;
                    events.push({ type: 'tag', x: p2.x, y: p2.y });
                }
            }
        }
    }

    // Powerup Logic
    if (powerups.length < 3 && Math.random() < 0.005) {
        powerups.push({
            id: Date.now(),
            x: Math.random() * (CONFIG.canvasWidth - 100) + 50,
            y: Math.random() * (CONFIG.canvasHeight - 100) + 50,
            type: 'speed'
        });
    }

    // Powerup Collision
    for (let i = powerups.length - 1; i >= 0; i--) {
        const pup = powerups[i];
        for (let id in players) {
            const p = players[id];
            const dx = p.x - pup.x;
            const dy = p.y - pup.y;
            if (Math.sqrt(dx * dx + dy * dy) < CONFIG.playerRadius + CONFIG.powerupRadius) {
                powerups.splice(i, 1);
                // Apply effect logic (return event or modify p)
                p.speedMult = CONFIG.speedBoostMult;
                // Set timeout logic handled in loop or via timestamp? 
                // For stateless physics, store "boostEndTime" in player
                p.boostEndTime = Date.now() + CONFIG.powerupDuration;
                break;
            }
        }
    }

    // Boost Expiry
    const now = Date.now();
    for (let id in players) {
        if (players[id].boostEndTime && now > players[id].boostEndTime) {
            players[id].speedMult = 1;
            delete players[id].boostEndTime;
        }
    }

    return { ...gameState, players, powerups, events };
}
