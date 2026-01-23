import Peer from 'peerjs';

class PeerService {
    constructor() {
        this.peer = null;
        this.myId = null;
        this.connections = []; // For Host
        this.hostConn = null; // For Client
        this.callbacks = {
            onOpen: () => { },
            onData: () => { },
            onConn: () => { }
        };
    }

    init(onOpen) {
        this.peer = new Peer();
        this.callbacks.onOpen = onOpen;

        this.peer.on('open', (id) => {
            this.myId = id;
            console.log("My Peer ID:", id);
            if (this.callbacks.onOpen) this.callbacks.onOpen(id);
        });

        this.peer.on('connection', (conn) => {
            console.log("Incoming connection:", conn.peer);
            this.connections.push(conn);
            conn.on('data', (data) => this.callbacks.onData(data, conn));
        });
    }

    connectToHost(hostId, onData) {
        this.hostConn = this.peer.connect(hostId);
        this.callbacks.onData = onData;

        this.hostConn.on('open', () => {
            console.log("Connected to host");
            this.hostConn.send({ type: 'join', id: this.myId });
        });

        this.hostConn.on('data', (data) => {
            if (onData) onData(data);
        });
    }

    broadcast(data) {
        this.connections.forEach(conn => {
            if (conn.open) conn.send(data);
        });
    }

    sendToHost(data) {
        if (this.hostConn && this.hostConn.open) {
            this.hostConn.send({ ...data, id: this.myId }); // ensure ID is attached
        }
    }
}

export const peerService = new PeerService();
