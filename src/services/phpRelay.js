import { useQuizStore } from '../store/quizStore';

class PhpRelayService {
    constructor() {
        this.baseUrl = ''; // Auto-detected or set manually
        this.eventSource = null;
        this.roomId = null;
        this.isHost = false;

        // Setup Base URL (assumes api.php is in the root of the serving domain)
        // For local dev, we might need a specific URL if PHP is running elsewhere
        this.baseUrl = window.location.origin + window.location.pathname.replace(/\/$/, '') + '/api.php';

        // Allow overriding via query param for testing ?api=...
        const params = new URLSearchParams(window.location.search);
        if (params.get('api')) this.baseUrl = params.get('api');
    }

    init() {
        // No heavy init needed for HTTP
        const storedId = useQuizStore.getState().myId;
        if (!storedId) {
            // Generate simple ID locally
            const newId = Math.floor(1000 + Math.random() * 9000).toString();
            useQuizStore.getState().setIdentity(newId);
            console.log("Generated Local ID:", newId);
        }
    }

    // --- Host Methods ---
    async broadcastState() {
        if (!this.roomId) return;

        const state = useQuizStore.getState();
        const payload = {
            type: 'SYNC',
            timestamp: Date.now(),
            state: {
                phase: state.phase,
                players: state.players,
                currentQuestion: state.currentQuestion,
                buzzers: state.buzzers
            }
        };

        try {
            await fetch(`${this.baseUrl}?action=send&room=${this.roomId}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
        } catch (e) {
            console.error("Failed to broadcast:", e);
        }
    }

    // --- Connection ---
    join(targetRoomId, name, callback) {
        if (this.eventSource) {
            this.eventSource.close();
        }

        this.roomId = targetRoomId;
        const myId = useQuizStore.getState().myId;

        console.log(`Connecting to Room ${targetRoomId} via SSE...`);
        console.log(`API URL: ${this.baseUrl}`);

        this.eventSource = new EventSource(`${this.baseUrl}?action=stream&room=${targetRoomId}`);

        this.eventSource.onmid = () => {
            console.log("SSE Connected");
            if (callback) callback(true);
        };

        this.eventSource.onopen = () => {
            console.log("SSE Open");
            if (callback) callback(true);

            // If I am a client joining, I need to announce myself
            // But in this architecture, Client needs to WRITE to the file too?
            // WAIT: If Clients write to the SAME file, they overwrite the State.
            // SOLUTION: Clients must SEND distinct messages, and Host must Read them?
            // OR: We use the file as a "Event Bus".

            // Current PHP Script overwrites the file. 
            // LIMITATION: This PHP script only supports One-Way Broadcast (Host -> Clients).
            // Clients need to send answers Back.

            // Client -> Host communication:
            // We need a "Inbox" for the host. 
            // Let's modify the PHP to handle "client_message" action? 

            // For now, let's assume we implement SENDING from Client as a POST 
            // modifying a DIFFERENT file? Or appending?
            // Appending is safer.
            this.sendJoinRequest(name);
        };

        this.eventSource.onmessage = (event) => {
            const data = JSON.parse(event.data);

            // If it's a SYNC packet from Host
            if (data.type === 'SYNC') {
                useQuizStore.getState().syncState(data.state);
            }

            // If I am Host, I need to listen for Client Answers?
            // See "Client-to-Host" logic below.
        };

        this.eventSource.onerror = (e) => {
            console.error("SSE Error", e);
            if (this.eventSource.readyState === EventSource.CLOSED) {
                if (callback) callback(false);
            }
        };
    }

    // Client sending data to Host
    async sendClientMessage(type, payload) {
        // In this simple PHP architecture, Clients will write to a side-channel 
        // that the Host polls, OR we rely on a shared state file if we are careful.
        // ACTUALLY: The best way with simple PHP is:
        // Client writes to `data/room_1234_inbox.json` (Append mode).
        // Host polls that inbox.

        // Let's stick to the current "POST" method but targeting a specific "event" file?
        // Simpler: Client sends POST to `?action=client_msg&room=...`

        const msg = {
            sender: useQuizStore.getState().myId,
            type,
            ...payload
        };

        // We'll trust the modified PHP to handle this (I need to update PHP first!)
        await fetch(`${this.baseUrl}?action=client_msg&room=${this.roomId}`, {
            method: 'POST',
            body: JSON.stringify(msg)
        });
    }

    sendJoinRequest(name) {
        this.sendClientMessage('JOIN', { name });
    }

    sendAnswer(index) {
        this.sendClientMessage('ANSWER', { answer: index });
    }

    // --- Host Polling for Client Messages ---
    // Since SSE is one-way (Server -> Client), and we are mostly Serverless-ish,
    // The Host needs to know when a Client answers.
    // The Host can ALSO subscribe to the SSE stream of a "Inbox" file?
    // Let's make the PHP support a separate stream for "up-stream" messages.

    startHostListener(roomId) {
        this.roomId = roomId;
        this.isHost = true;

        // Host listens to the INBOX stream
        const inboxSource = new EventSource(`${this.baseUrl}?action=stream_inbox&room=${roomId}`);

        inboxSource.onmessage = (event) => {
            const data = JSON.parse(event.data);
            console.log("Host received:", data);

            if (data.type === 'JOIN') {
                useQuizStore.getState().addPlayer(data.sender, data.name);
                this.broadcastState(); // Sync back
            }
            if (data.type === 'ANSWER') {
                useQuizStore.getState().recordAnswer(data.sender, data.answer);
                this.broadcastState();
            }
        };
    }
}

export const peerService = new PhpRelayService();
