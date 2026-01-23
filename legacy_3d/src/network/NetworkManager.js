import Peer from 'peerjs';
import { useGameStore } from '../store/gameStore';

class NetworkManager {
    constructor() {
        this.peer = null;
        this.connections = []; // Host: array of conns
        this.hostConn = null;  // Client: conn to host
    }

    init() {
        const setIdentity = useGameStore.getState().setIdentity;
        this.peer = new Peer();

        this.peer.on('open', (id) => {
            console.log("My Peer ID:", id);
            setIdentity(id);
        });

        this.peer.on('connection', (conn) => {
            this.handleIncomingConnection(conn);
        });
    }

    // --- Host Logic ---
    handleIncomingConnection(conn) {
        this.connections.push(conn);
        conn.on('open', () => {
            console.log("Connected to client:", conn.peer);

            // Send initial state
            const state = useGameStore.getState();
            conn.send({ type: 'SYNC', players: state.players });

            // Register player
            useGameStore.getState().updatePlayer(conn.peer, {
                position: [0, 0.5, 0],
                color: '#' + Math.floor(Math.random() * 16777215).toString(16)
            });
        });

        conn.on('data', (data) => {
            // Relay inputs/moves to everyone (Simple star topology)
            if (data.type === 'MOVE') {
                useGameStore.getState().updatePlayer(data.id, { position: data.position });
                this.broadcast({ type: 'UPDATE_PEER', id: data.id, position: data.position }, conn);
            }
        });

        conn.on('close', () => {
            useGameStore.getState().removePlayer(conn.peer);
        });
    }

    broadcast(data, excludeConn = null) {
        this.connections.forEach(conn => {
            if (conn !== excludeConn && conn.open) conn.send(data);
        });
    }

    // --- Client Logic ---
    joinGame(hostId) {
        this.hostConn = this.peer.connect(hostId);
        const myId = useGameStore.getState().myId;

        this.hostConn.on('open', () => {
            console.log("Joined host:", hostId);
            useGameStore.getState().setRoom(hostId, false);
            useGameStore.getState().updatePlayer(myId, {
                position: [0, 0.5, 0],
                color: '#00f3ff'
            });
        });

        this.hostConn.on('data', (data) => {
            if (data.type === 'SYNC') {
                useGameStore.getState().syncState({ players: data.players });
            }
            if (data.type === 'UPDATE_PEER') {
                useGameStore.getState().updatePlayer(data.id, { position: data.position });
            }
        });
    }

    sendMove(position) {
        const myId = useGameStore.getState().myId;
        // Update local
        useGameStore.getState().updatePlayer(myId, { position });

        // Send network
        if (this.hostConn && this.hostConn.open) {
            this.hostConn.send({ type: 'MOVE', id: myId, position });
        } else if (useGameStore.getState().isHost) {
            this.broadcast({ type: 'UPDATE_PEER', id: myId, position });
        }
    }
}

export const networkManager = new NetworkManager();
