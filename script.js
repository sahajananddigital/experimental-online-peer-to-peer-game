// Game Configuration
const CONFIG = {
    canvasWidth: window.innerWidth,
    canvasHeight: window.innerHeight,
    playerRadius: 20,
    playerSpeed: 6, // Slightly faster
    tagCooldown: 2000 // ms
};

// UI Elements
const uiElements = {
    lobby: document.getElementById('lobby-screen'),
    hud: document.getElementById('game-hud'),
    createBtn: document.getElementById('create-btn'),
    joinBtn: document.getElementById('join-btn'),
    joinInput: document.getElementById('join-id-input'),
    statusMsg: document.getElementById('status-msg'),
    displayRoomId: document.getElementById('display-room-id'),
    playerCount: document.getElementById('player-count'),
    gameMessage: document.getElementById('game-message'),
    copyBtn: document.getElementById('copy-btn')
};

// Game State
let gameState = {
    players: {}, // id -> {x, y, color, isIt, id, vx, vy}
    particles: [], // {x, y, vx, vy, life, color}
    isHost: false,
    myId: null,
    hostId: null
};

// PeerJS Instance
let peer = null;
let connections = []; // For Host: list of client connections
let hostConnection = null; // For Client: connection to host

// Canvas Setup
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
canvas.width = CONFIG.canvasWidth;
canvas.height = CONFIG.canvasHeight;

window.addEventListener('resize', () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    // Only update logical bounds if we are Host or not connected yet
    if (gameState.isHost || !hostConnection) {
        CONFIG.canvasWidth = window.innerWidth;
        CONFIG.canvasHeight = window.innerHeight;
    }
    // If Client, we wait for Host to send new dimensions (or we just view a smaller viewport of the large world)
    // For this simple game, we'll let the Client see the whole world based on Host's dims, 
    // effectively potentially zooming or panning (but here just updating CONFIG might be enough if we use it for logic).
    // Actually, to keep it simple: Client always accepts Host's CONFIG dimensions for logic, 
    // but canvas.width/height is for rendering. 
    // We already handle this in handleNetworkMessage.
});

// Input Handling
const keys = {};
window.addEventListener('keydown', (e) => keys[e.key] = true);
window.addEventListener('keyup', (e) => keys[e.key] = false);

// --- Networking Functions ---

function initPeer() {
    peer = new Peer(); // Auto-generate ID

    uiElements.statusMsg.textContent = "Connecting to network...";
    uiElements.createBtn.disabled = true;
    uiElements.joinBtn.disabled = true;

    peer.on('open', (id) => {
        gameState.myId = id;
        console.log('My Peer ID:', id);
        uiElements.statusMsg.textContent = "Ready! Peer ID generated.";
        uiElements.createBtn.disabled = false;
        uiElements.joinBtn.disabled = false;

        // Auto-join if URL param exists
        const urlParams = new URLSearchParams(window.location.search);
        const joinId = urlParams.get('join');
        if (joinId) {
            uiElements.joinInput.value = joinId;
            joinRoom();
        }
    });

    peer.on('connection', (conn) => {
        if (gameState.isHost) {
            handleIncomingConnection(conn);
        } else {
            conn.close();
        }
    });

    peer.on('error', (err) => {
        console.error(err);
        uiElements.statusMsg.textContent = "Error: " + err.type;
        if (err.type === 'peer-unavailable') {
            uiElements.statusMsg.textContent = "Room not found or host left.";
        }
    });
}

function createRoom() {
    if (!gameState.myId) {
        uiElements.statusMsg.textContent = "Error: Network not ready yet. Wait a moment.";
        return;
    }
    gameState.isHost = true;
    gameState.hostId = gameState.myId;

    addPlayer(gameState.myId);

    uiElements.lobby.classList.remove('active');
    uiElements.hud.classList.remove('hidden');
    uiElements.displayRoomId.textContent = gameState.myId;
    updatePlayerCount();

    requestAnimationFrame(gameLoop);
}

function joinRoom() {
    const roomId = uiElements.joinInput.value.trim();
    if (!roomId) {
        uiElements.statusMsg.textContent = "Please enter a Room ID";
        return;
    }

    uiElements.statusMsg.textContent = "Connecting...";
    gameState.isHost = false;
    gameState.hostId = roomId;

    hostConnection = peer.connect(roomId);

    hostConnection.on('open', () => {
        console.log("Connected to Host");
        uiElements.lobby.classList.remove('active');
        uiElements.hud.classList.remove('hidden');
        uiElements.displayRoomId.textContent = roomId;

        hostConnection.send({ type: 'join', id: gameState.myId });
        requestAnimationFrame(gameLoop); // Start loop for client rendering
    });

    hostConnection.on('data', (data) => {
        handleNetworkMessage(data);
    });

    hostConnection.on('close', () => {
        alert("Host disconnected / Game ended");
        location.href = window.location.pathname; // Reset
    });
}

function handleIncomingConnection(conn) {
    connections.push(conn);

    conn.on('open', () => {
        console.log("Client connected:", conn.peer);
    });

    conn.on('data', (data) => {
        if (data.type === 'join') {
            addPlayer(data.id);
            broadcastState();
        } else if (data.type === 'input') {
            updatePlayerInput(data.id, data.keys);
        }
    });

    conn.on('close', () => {
        console.log("Client disconnected:", conn.peer);
        removePlayer(conn.peer);
        connections = connections.filter(c => c !== conn);
        updatePlayerCount();
    });
}

function handleNetworkMessage(data) {
    if (data.type === 'state') {
        gameState.players = data.players;

        // Handle particles sent by host for events? 
        // Or just let client simulate particles based on state changes (if we tracked them).
        // For simplicity, Host sends particle events.
        if (data.events) {
            data.events.forEach(event => {
                if (event.type === 'tag') {
                    createExplosion(event.x, event.y, event.color);
                    showGameMessage("PAGAR!", event.color); // "Tagged!"
                }
            });
        }

        updatePlayerCount();
    }
}

function broadcastState(events = []) {
    const payload = {
        type: 'state',
        players: gameState.players,
        events: events
    };
    connections.forEach(conn => {
        if (conn.open) {
            conn.send(payload);
        }
    });
}

// --- Game Logic ---

function addPlayer(id) {
    gameState.players[id] = {
        id: id,
        x: Math.random() * (canvas.width - 100) + 50,
        y: Math.random() * (canvas.height - 100) + 50,
        color: id === gameState.hostId ? '#00f3ff' : '#bc13fe',
        isIt: false,
        vx: 0,
        vy: 0
    };

    // Logic for who is IT
    const pIds = Object.keys(gameState.players);
    if (pIds.length === 1) {
        // Solo, not it
    } else if (pIds.length === 2) {
        // First 2 players, Host becomes IT
        gameState.players[gameState.hostId].isIt = true;
        gameState.players[gameState.hostId].color = '#ff0055';
    } else {
        // New joiners are just runners
    }

    updatePlayerCount();
}

function removePlayer(id) {
    if (gameState.players[id]) {
        const wasIt = gameState.players[id].isIt;
        delete gameState.players[id];

        // If 'It' left, pick a random new 'It'
        if (wasIt) {
            const pIds = Object.keys(gameState.players);
            if (pIds.length > 0) {
                const newIt = pIds[Math.floor(Math.random() * pIds.length)];
                gameState.players[newIt].isIt = true;
                gameState.players[newIt].color = '#ff0055';
            }
        }
    }
}

function updatePlayerCount() {
    uiElements.playerCount.textContent = `Players: ${Object.keys(gameState.players).length}`;
}

function updatePlayerInput(id, inputKeys) {
    const p = gameState.players[id];
    if (!p) return;

    const speed = CONFIG.playerSpeed;
    // Acceleration based movement feels better, but keeping it simple/instant for network responsiveness
    p.vx = 0;
    p.vy = 0;

    if (inputKeys['ArrowUp'] || inputKeys['w']) p.vy = -speed;
    if (inputKeys['ArrowDown'] || inputKeys['s']) p.vy = speed;
    if (inputKeys['ArrowLeft'] || inputKeys['a']) p.vx = -speed;
    if (inputKeys['ArrowRight'] || inputKeys['d']) p.vx = speed;
}

function updatePhysics() {
    let events = []; // Events to broadcast

    for (let id in gameState.players) {
        let p = gameState.players[id];

        if (gameState.isHost && id === gameState.myId) {
            updatePlayerInput(id, keys); // Host input
        }

        // Basic movement
        p.x += p.vx;
        p.y += p.vy;

        // Bounds with bounce effect (optional) or clamp
        if (p.x < CONFIG.playerRadius) p.x = CONFIG.playerRadius;
        if (p.x > canvas.width - CONFIG.playerRadius) p.x = canvas.width - CONFIG.playerRadius;
        if (p.y < CONFIG.playerRadius) p.y = CONFIG.playerRadius;
        if (p.y > canvas.height - CONFIG.playerRadius) p.y = canvas.height - CONFIG.playerRadius;
    }

    // Host Collisions
    if (gameState.isHost) {
        const tagEvent = checkCollisions();
        if (tagEvent) events.push(tagEvent);
        broadcastState(events);
    }
}

let lastTagTime = 0;
function checkCollisions() {
    const playerIds = Object.keys(gameState.players);
    for (let i = 0; i < playerIds.length; i++) {
        for (let j = i + 1; j < playerIds.length; j++) {
            const p1 = gameState.players[playerIds[i]];
            const p2 = gameState.players[playerIds[j]];

            const dx = p1.x - p2.x;
            const dy = p1.y - p2.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < CONFIG.playerRadius * 2) {
                return handleTag(p1, p2);
            }
        }
    }
    return null;
}

function handleTag(p1, p2) {
    const now = Date.now();
    if (now - lastTagTime < CONFIG.tagCooldown) return null;

    if (p1.isIt && !p2.isIt) {
        return swapRoles(p1, p2);
    } else if (!p1.isIt && p2.isIt) {
        return swapRoles(p2, p1);
    }
    return null;
}

function swapRoles(tagger, victim) {
    lastTagTime = Date.now();

    tagger.isIt = false;
    tagger.color = tagger.id === gameState.hostId ? '#00f3ff' : '#bc13fe';

    victim.isIt = true;
    victim.color = '#ff0055';

    // Create local explosion for host
    createExplosion(victim.x, victim.y, '#ff0055');
    showGameMessage("TAGGED!", '#ff0055');

    return { type: 'tag', x: victim.x, y: victim.y, color: '#ff0055' };
}

// --- Visuals & Particles ---

function createExplosion(x, y, color) {
    for (let i = 0; i < 20; i++) {
        gameState.particles.push({
            x: x,
            y: y,
            vx: (Math.random() - 0.5) * 10,
            vy: (Math.random() - 0.5) * 10,
            life: 1.0,
            color: color
        });
    }
}

function updateParticles() {
    for (let i = gameState.particles.length - 1; i >= 0; i--) {
        let p = gameState.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.05;
        if (p.life <= 0) {
            gameState.particles.splice(i, 1);
        }
    }
}

function showGameMessage(text, color) {
    const msg = uiElements.gameMessage;
    msg.textContent = text;
    msg.style.color = color;
    msg.style.textShadow = `0 0 20px ${color}`;
    msg.classList.add('visible');
    msg.classList.remove('hidden');

    setTimeout(() => {
        msg.classList.remove('visible');
        setTimeout(() => msg.classList.add('hidden'), 500);
    }, 1000);
}

// --- Render Loop ---

function draw() {
    // Semi-transparent clear for trails
    ctx.fillStyle = 'rgba(5, 5, 16, 0.2)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw Particles
    gameState.particles.forEach(p => {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.life;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1.0;
    });

    // Draw Players
    for (let id in gameState.players) {
        const p = gameState.players[id];

        ctx.shadowBlur = 20;
        ctx.shadowColor = p.color;

        ctx.beginPath();
        ctx.arc(p.x, p.y, CONFIG.playerRadius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.closePath();

        ctx.shadowBlur = 0;

        // Indicator for 'It'
        if (p.isIt) {
            ctx.strokeStyle = "#fff";
            ctx.lineWidth = 3;
            ctx.setLineDash([5, 5]);
            ctx.beginPath();
            ctx.arc(p.x, p.y, CONFIG.playerRadius + 8, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
        }

        // Draw Name/ID
        ctx.fillStyle = "rgba(255,255,255,0.7)";
        ctx.textAlign = "center";
        ctx.font = "12px sans-serif";
        ctx.fillText(id === gameState.myId ? "YOU" : id.substring(0, 4), p.x, p.y - 35);
    }
}

function gameLoop() {
    if (gameState.isHost) {
        updatePhysics();
    } else {
        if (hostConnection && hostConnection.open) {
            hostConnection.send({ type: 'input', keys: keys });
        }
    }

    updateParticles();
    draw();
    requestAnimationFrame(gameLoop);
}

// --- Event Listeners ---

uiElements.createBtn.addEventListener('click', createRoom);
uiElements.joinBtn.addEventListener('click', joinRoom);

uiElements.copyBtn.addEventListener('click', () => {
    const joinUrl = `${window.location.protocol}//${window.location.host}${window.location.pathname}?join=${gameState.myId}`;
    navigator.clipboard.writeText(joinUrl).then(() => {
        const originalText = uiElements.copyBtn.textContent;
        uiElements.copyBtn.textContent = "Copied!";
        setTimeout(() => uiElements.copyBtn.textContent = originalText, 2000);
    });
});

// Start
initPeer();

// --- Export for Testing ---
window.GameLogic = {
    checkCollisions: checkCollisions,
    handleTag: handleTag,
    swapRoles: swapRoles,
    setGameState: (state) => { gameState = state; } // Helper for tests
};
