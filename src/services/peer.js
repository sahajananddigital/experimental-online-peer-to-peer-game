import { useQuizStore } from '../store/quizStore';
import { APP_CONFIG } from '../config';

class PhpRelayService {
    constructor() {
        this.baseUrl = '';
        this.pollInterval = null;
        this.inboxInterval = null;
        this.roomId = null;
        this.processedMessages = new Set();

        // Always use production API for consistency
        this.baseUrl = APP_CONFIG.DEFAULT_API_URL;

        // Allow overriding via query param for testing ?api=...
        const params = new URLSearchParams(window.location.search);
        if (params.get('api')) this.baseUrl = params.get('api');

        console.log("Using API Endpoint (Polling Mode):", this.baseUrl);
        this.currentPollSessionId = 0; // Track active polling session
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
        console.log(`Hosting Room ${roomId} (Long Polling Mode)...`);

        this.isHostPolling = true;
        this.lastInboxId = 0;

        // Start new host session
        this.currentPollSessionId++;
        const mySessionId = this.currentPollSessionId;

        this.pollInboxLoop(roomId, mySessionId);

        // Initial broadcast
        this.broadcastState();
    }

    async pollInboxLoop(roomId, sessionId) {
        // Stop if this session is no longer active
        if (!this.isHostPolling || sessionId !== this.currentPollSessionId) return;

        try {
            // Long poll - wait for new messages > lastInboxId
            const res = await fetch(`${this.baseUrl}?action=fetch_inbox&room=${roomId}&last_id=${this.lastInboxId}&_=${Date.now()}`);
            if (res.ok) {
                const text = await res.text();
                // Parse newline-separated JSON
                const lines = text.split('\n');
                lines.forEach(line => {
                    if (!line.trim()) return;
                    try {
                        const wrapper = JSON.parse(line);

                        // Update tracking ID to the latest message we received
                        if (wrapper.id && wrapper.id > this.lastInboxId) {
                            this.lastInboxId = wrapper.id;
                        }

                        // Robust Deduping using DB ID
                        const msgId = wrapper.id || (wrapper.timestamp + '_' + (wrapper.data.sender || 'anon'));
                        if (this.processedMessages.has(msgId)) return;
                        this.processedMessages.add(msgId);

                        const data = wrapper.data;
                        if (data.type === 'JOIN') {
                            useQuizStore.getState().addPlayer(data.sender, data.name);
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
            }
        } catch (e) { console.error("Inbox Poll Error", e); }

        // Immediately poll again (effective loop)
        if (this.isHostPolling && sessionId === this.currentPollSessionId) {
            // Dynamic Host Polling
            const phase = useQuizStore.getState().phase;
            const interval = (phase === 'gameover') ? 10000 : 100; // 10s if game over, else 100ms

            setTimeout(() => this.pollInboxLoop(roomId, sessionId), interval);
        }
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

        // Start new client session
        this.currentPollSessionId++;
        const mySessionId = this.currentPollSessionId;

        // Start Recursive Long Polling
        this.startLongPolling(targetRoomId, mySessionId);

        // Initial Join Request
        setTimeout(() => {
            this.sendJoinRequest(name);
            useQuizStore.getState().setRoom(targetRoomId, false);
            if (callback) callback(true);
        }, 100);
    }

    async startLongPolling(roomId, sessionId) {
        // STRICT CHECK: If session ID changed, STOP immediately
        if (!this.isPolling || sessionId !== this.currentPollSessionId) return;

        try {
            // Short Polling (wait=0) to prevent PHP process exhaustion
            const res = await fetch(`${this.baseUrl}?action=fetch&room=${roomId}&ts=${this.lastKnownTs}&wait=0&_=${Date.now()}`);
            if (res.ok) {
                const data = await res.json();

                if (data.state) {
                    this.lastKnownTs = data.timestamp; // Update TS
                    if (data.state.state) {
                        useQuizStore.getState().syncState(data.state.state);
                    }
                }
            }
        } catch (e) {
            // Ignore network errors
        }

        // Determine polling speed based on Game Phase to reduce load
        const phase = useQuizStore.getState().phase;

        // Stop Polling completely if Game Over
        // User requested: "All user goto main screen".
        // To detect the "Reset" signal from Host, we MUST poll, but very slowly.
        if (phase === 'gameover') {
            interval = 6000;
        }

        // Base Interval
        let interval = 4000; // Default 4s (Reduced from 2s)

        // Slower polling during static phases
        if (phase === 'lobby' || phase === 'result' || phase === 'leaderboard') {
            interval = 5000; // 5s
        }

        // Faster polling ONLY when we need to catch the next question start
        // But even then, 3s is safe for 100 users
        if (phase === 'reading') {
            interval = 3000;
        }

        // Add Random Jitter (0-1000ms) to prevent "Thundering Herd"
        interval += Math.random() * 1000;

        // Poll again ONLY if ID matches
        if (this.isPolling && sessionId === this.currentPollSessionId) {
            setTimeout(() => this.startLongPolling(roomId, sessionId), interval);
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

    // Host: clean up DB on finish
    async deleteRoom() {
        if (!this.roomId) return;
        try {
            await fetch(`${this.baseUrl}?action=cleanup&room=${this.roomId}`);
            console.log("Room cleaned up");
        } catch (e) { console.error("Cleanup failed", e); }
    }
}

export const peerService = new PhpRelayService();
