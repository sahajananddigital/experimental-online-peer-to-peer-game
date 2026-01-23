import { useQuizStore } from '../store/quizStore';

class PhpRelayService {
    constructor() {
        this.baseUrl = '';
        this.eventSource = null;
        this.inboxSource = null;
        this.roomId = null;

        // Configuration:
        // Local: uses relative path (vite proxy or same server)
        // Production: uses the specific API domain provided by user
        // Always use production API for consistency
        // This ensures local dev (localhost) connects to the live backend, avoiding 404s
        this.baseUrl = 'https://api.sahajananddigital.in/quiz-backend/quiz-api.php';

        // Allow overriding via query param for testing ?api=...
        const params = new URLSearchParams(window.location.search);
        if (params.get('api')) this.baseUrl = params.get('api');

        console.log("Using API Endpoint:", this.baseUrl);
    }

    init() {
        // No heavy init needed for HTTP, just ensure ID exists
        const storedId = useQuizStore.getState().myId;
        if (!storedId) {
            // Generate simple 4-digit ID
            const newId = Math.floor(1000 + Math.random() * 9000).toString();
            useQuizStore.getState().setIdentity(newId);
        }
    }

    // --- Host Methods ---

    // Call this when user clicks "Host Game"
    startHost(roomId) {
        this.roomId = roomId;
        console.log(`Hosting Room ${roomId} on Relay...`);

        if (this.inboxSource) this.inboxSource.close();

        // Listen for incoming messages from players
        this.inboxSource = new EventSource(`${this.baseUrl}?action=stream_inbox&room=${roomId}`);

        this.inboxSource.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                // console.log("Host inbox:", data);

                if (data.type === 'JOIN') {
                    useQuizStore.getState().addPlayer(data.sender, data.name);
                    this.broadcastState();
                }
                if (data.type === 'ANSWER') {
                    useQuizStore.getState().recordAnswer(data.sender, data.answer);
                    this.broadcastState();
                }
            } catch (e) {
                console.error("Inbox Parse Error", e);
            }
        };

        this.inboxSource.onerror = (e) => {
            // console.warn("Inbox stream reconnecting...");
        };

        // Initial broadcast to create the room file
        this.broadcastState();
    }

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
            console.error("Broadcast failed:", e);
        }
    }

    // --- Client Methods ---
    join(targetRoomId, name, callback) {
        if (this.eventSource) this.eventSource.close();

        this.roomId = targetRoomId;

        console.log(`Connecting to Room ${targetRoomId}...`);

        this.eventSource = new EventSource(`${this.baseUrl}?action=stream&room=${targetRoomId}`);

        this.eventSource.onopen = () => {
            console.log("Connected to Stream");
            this.sendJoinRequest(name);

            // CRITICAL: Update Store to switch UI from Lobby to PlayerView
            useQuizStore.getState().setRoom(targetRoomId, false);

            if (callback) callback(true);
        };

        this.eventSource.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                if (data.type === 'SYNC') {
                    useQuizStore.getState().syncState(data.state);
                }
            } catch (e) {
                console.error("Stream Parse Error", e);
            }
        };

        this.eventSource.onerror = (e) => {
            // EventSource auto-retries
            if (this.eventSource.readyState === EventSource.CLOSED) {
                if (callback) callback(false);
            }
        };
    }

    async sendClientMessage(type, payload) {
        const msg = {
            sender: useQuizStore.getState().myId,
            type,
            ...payload
        };

        try {
            await fetch(`${this.baseUrl}?action=client_msg&room=${this.roomId}`, {
                method: 'POST',
                body: JSON.stringify(msg)
            });
        } catch (e) {
            console.error("Client send failed:", e);
        }
    }

    sendJoinRequest(name) {
        this.sendClientMessage('JOIN', { name });
    }

    sendAnswer(index) {
        this.sendClientMessage('ANSWER', { answer: index });
    }
}

export const peerService = new PhpRelayService();
