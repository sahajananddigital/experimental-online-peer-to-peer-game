import Peer from 'peerjs';
import { useQuizStore } from '../store/quizStore';

class PeerService {
    constructor() {
        this.peer = null;
        this.connections = []; // Host conns
        this.hostConn = null;  // Client conn
    }

    init() {
        if (this.peer && !this.peer.destroyed) return; // Already initialized

        const storedId = useQuizStore.getState().myId;

        // Robust ICE Configuration for better NAT traversal
        const peerConfig = {
            config: {
                iceServers: [
                    { urls: 'stun:stun.l.google.com:19302' },
                    { urls: 'stun:global.stun.twilio.com:3478' }
                ]
            }
        };

        this.peer = storedId ? new Peer(storedId, peerConfig) : new Peer(peerConfig);

        this.peer.on('open', (id) => {
            console.log("My Peer ID:", id);
            useQuizStore.getState().setIdentity(id);

            // If I am a client reconnecting, checking if I need to rejoin logic could go here
            // But usually the UI component will trigger join based on stored roomId
        });

        this.peer.on('error', (err) => {
            console.error("Peer Error:", err);

            // Handle common connection errors
            if (err.type === 'unavailable-id') {
                useQuizStore.getState().setIdentity(null);
                this.peer = new Peer(peerConfig); // Retry
            } else if (err.type === 'peer-unavailable') {
                alert("❌ Connection Failed: Host not found. Check the ID and try again.");
            } else if (err.type === 'network' || err.type === 'disconnected') {
                alert("⚠ Network Issue: You lost connection to the server.");
            }
        });

        // Host Listener
        this.peer.on('connection', (conn) => {
            this.connections.push(conn);
            conn.on('open', () => {
                console.log('Client connected:', conn.peer);
            });
            conn.on('data', (data) => this.handleDataHost(data, conn));
        });
    }

    // Generic Broadcast
    broadcast(data) {
        this.connections.forEach(c => {
            if (c.open) c.send(data);
        });
    }

    // --- Host Methods ---
    broadcastState() {
        const state = useQuizStore.getState();
        const payload = {
            type: 'SYNC',
            state: {
                phase: state.phase,
                players: state.players,
                currentQuestion: state.currentQuestion,
                buzzers: state.buzzers
            }
        };
        this.broadcast(payload);
    }

    handleDataHost(data, conn) {
        if (data.type === 'JOIN') {
            useQuizStore.getState().addPlayer(conn.peer, data.name);
            this.broadcastState();
        }
        if (data.type === 'ANSWER') {
            useQuizStore.getState().recordAnswer(conn.peer, data.answer);
            this.broadcastState();
        }
    }

    // --- Client Methods ---
    join(hostId, name) {
        if (!this.peer) {
            console.log("Peer not ready, initializing...");
            this.init();
        }

        if (!this.peer || this.peer.destroyed) {
            console.error("Peer failed to initialize");
            return;
        }

        this.hostConn = this.peer.connect(hostId);
        this.hostConn.on('open', () => {
            useQuizStore.getState().setRoom(hostId, false);
            this.hostConn.send({ type: 'JOIN', name });
        });
        this.hostConn.on('data', (data) => {
            if (data.type === 'SYNC') {
                useQuizStore.getState().syncState(data.state);
            }
        });
    }

    sendAnswer(index) {
        if (this.hostConn) this.hostConn.send({ type: 'ANSWER', answer: index });
    }
}

export const peerService = new PeerService();
