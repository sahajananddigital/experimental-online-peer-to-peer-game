import { useQuizStore } from '../store/quizStore';

class PhpRelayService {
    constructor() {
        this.baseUrl = '';
        this.pollInterval = null;
        this.inboxInterval = null;
        this.roomId = null;
        this.processedMessages = new Set();

        // Always use production API for consistency
        this.baseUrl = 'https://api.sahajananddigital.in/quiz-backend/quiz-api.php';

        // Allow overriding via query param for testing ?api=...
        const params = new URLSearchParams(window.location.search);
        if (params.get('api')) this.baseUrl = params.get('api');

        console.log("Using API Endpoint (Polling Mode):", this.baseUrl);
    }

    init() {
        const storedId = useQuizStore.getState().myId;
        if (!storedId) {
            const newId = Math.floor(1000 + Math.random() * 9000).toString();
            useQuizStore.getState().setIdentity(newId);
        }
    }

    // --- Host Methods ---
    startHost(roomId) {
        this.roomId = roomId;
        console.log(`Hosting Room ${roomId} (Polling Mode)...`);

        if (this.inboxInterval) clearInterval(this.inboxInterval);

        // Polling Loop for Inbox
        this.inboxInterval = setInterval(async () => {
            try {
                const res = await fetch(`${this.baseUrl}?action=fetch_inbox&room=${roomId}`);
                if (!res.ok) return;
                const text = await res.text();

                // Parse newline-separated JSON
                const lines = text.split('\n');
                lines.forEach(line => {
                    if (!line.trim()) return;
                    try {
                        const wrapper = JSON.parse(line);
                        // Robust Deduping using DB ID (guaranteed unique)
                        const msgId = wrapper.id || (wrapper.timestamp + '_' + (wrapper.data.sender || 'anon'));

                        // Avoid reprocessing
                        if (this.processedMessages.has(msgId)) return;
                        this.processedMessages.add(msgId);

                        const data = wrapper.data;
                        if (data.type === 'JOIN') {
                            useQuizStore.getState().addPlayer(data.sender, data.name);
                            // Auto-sync back to confirm join
                            this.broadcastState();
                        }
                        if (data.type === 'LEAVE') {
                            useQuizStore.getState().removePlayer(data.sender);
                            this.broadcastState();
                        }
                        if (data.type === 'ANSWER') {
                            useQuizStore.getState().recordAnswer(data.sender, data.answer);
                            this.broadcastState();
                        }
                    } catch (e) { }
                });
            } catch (e) { console.error("Inbox Poll Error", e); }
        }, 3000); // Poll every 3s (Reduced frequency)

        // Initial broadcast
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
        this.roomId = targetRoomId;
        console.log(`Joining Room ${targetRoomId} (Long Polling)...`);

        this.lastKnownTs = 0;
        this.isPolling = true;

        // Start Recursive Long Polling
        this.startLongPolling(targetRoomId);

        // Initial Join Request
        setTimeout(() => {
            this.sendJoinRequest(name);
            useQuizStore.getState().setRoom(targetRoomId, false);
            if (callback) callback(true);
        }, 100);
    }

    async startLongPolling(roomId) {
        if (!this.isPolling) return;

        try {
            // Ask server: "Give me data IF it is newer than lastKnownTs"
            const res = await fetch(`${this.baseUrl}?action=fetch&room=${roomId}&ts=${this.lastKnownTs}&_=${Date.now()}`);
            if (res.ok) {
                const data = await res.json();

                // If we got actual data (not just 'no_change')
                if (data.state) {
                    this.lastKnownTs = data.timestamp; // Update TS
                    if (data.state.state) {
                        useQuizStore.getState().syncState(data.state.state);
                    }
                }
            }
        } catch (e) {
            // Ignore network timeouts (normal for long polling)
        }

        // Immediately poll again (Effective "Push")
        if (this.isPolling) {
            setTimeout(() => this.startLongPolling(roomId), 100);
        }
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
        } catch (e) { console.error("Client send failed:", e); }
    }

    sendJoinRequest(name) { this.sendClientMessage('JOIN', { name }); }
    sendLeaveRequest() { this.sendClientMessage('LEAVE', {}); }
    sendAnswer(index) { this.sendClientMessage('ANSWER', { answer: index }); }
}

export const peerService = new PhpRelayService();
