# AI Brain: Neon Tag

## Project Overview
"Neon Tag" is a browser-based peer-to-peer multiplayer game using PeerJS (WebRTC) for networking and HTML5 Canvas for rendering. Players move circles (avatars) on a canvas. One player is "IT" and must tag others to swap roles. The game features a neon aesthetic with particle effects.

## Architecture
- **Frontend**: Plain HTML/CSS/JS.
- **Networking**: PeerJS (Mesh networking, but logically Client-Host authority).
  - **Host**: The player who creates the room. Holds authoritative state (`gameState.players` positions, speeds, "IT" status).
  - **Client**: Connects to Host. Sends input (`keys`), receives `state` updates from Host.
- **Physics**: Simple velocity-based movement with cooldowns on tagging.
- **Rendering**: `requestAnimationFrame` loop clearing and redrawing canvas 60fps.

## Key Files
- `index.html`: UI layer (Lobby, HUD) and Canvas.
- `script.js`:
  - `CONFIG`: Global constants.
  - `gameState`: Local copy of game state.
  - `initPeer()`: PeerJS initialization.
  - `gameLoop()`: Main cycle.
  - `broadcastState()`: (Host only) Sends state to all clients.
  - `updatePhysics()`: (Host only) Updates positions and checks collisions.
- `style.css`: Neon visual styling.

## State Management
`gameState` object structure:
```javascript
{
    players: {
        [peerId]: {
            x, y,       // Position
            vx, vy,     // Velocity
            color,      // Visuals
            isIt,       // "IT" status (boolean)
        }
    },
    particles: [],      // Visual effects (local only usually, but sometimes triggered by events)
    isHost,             // Boolean
    myId,               // Own Peer ID
    hostId              // Peer ID of the host
}
```

## Known Issues / TODOs
- [x] **State Sync**: Clients might have different canvas sizes. Host needs to enforce world boundaries.
- [ ] **Latency Prediction**: Currently no client-side prediction; movement may feel laggy on high ping.
- [ ] **Lobby logic**: If Host leaves, game ends. No migration.

## Testing Strategy
- Unit tests for collision logic and state transitions (`test_suite.js`).
- Manual network testing (Host/Join).
