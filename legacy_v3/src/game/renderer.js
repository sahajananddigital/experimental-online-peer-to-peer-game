import { CONFIG } from './physics';

export function drawGame(ctx, gameState, myId) {
    if (!ctx) return;
    const width = ctx.canvas.width;
    const height = ctx.canvas.height;

    // Clear
    ctx.fillStyle = 'rgba(5, 5, 16, 0.3)';
    ctx.fillRect(0, 0, width, height);

    // Powerups
    gameState.powerups.forEach(pup => {
        ctx.shadowBlur = 15;
        ctx.shadowColor = "#ffff00";
        ctx.fillStyle = "#ffff00";
        ctx.beginPath();
        const r = CONFIG.powerupRadius + Math.sin(Date.now() / 200) * 3;
        ctx.arc(pup.x, pup.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
    });

    // Players
    Object.keys(gameState.players).forEach(id => {
        const p = gameState.players[id];
        ctx.shadowBlur = 20;
        ctx.shadowColor = p.color || (p.isIt ? '#ff0055' : '#00f3ff');

        ctx.beginPath();
        ctx.arc(p.x, p.y, CONFIG.playerRadius, 0, Math.PI * 2);
        ctx.fillStyle = p.isIt ? '#ff0055' : (p.color || '#00f3ff');
        ctx.fill();
        ctx.shadowBlur = 0;

        // Label
        ctx.fillStyle = "white";
        ctx.font = "12px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(id === myId ? "YOU" : id.substring(0, 4), p.x, p.y - 30);
    });
}
