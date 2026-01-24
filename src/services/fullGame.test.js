import { describe, it, expect, vi, beforeEach, beforeAll, afterEach } from 'vitest';
import { useQuizStore } from '../store/quizStore';
import { peerService } from './peer';
import { getPhpInstance, runPhpRequest } from '../test-utils/wasmShim';

// Mock Config
vi.mock('../config', () => ({
    APP_CONFIG: {
        DEFAULT_API_URL: 'https://mock-api.com'
    }
}));

describe('Full Game E2E Simulation (Host + WASM Backend)', () => {
    let php;

    beforeAll(async () => {
        php = await getPhpInstance();
        if (!php) console.warn("PHP WASM skipped");
    });

    beforeEach(() => {
        useQuizStore.getState().resetGame();
        vi.useFakeTimers();

        // Setup Fetch Mock backed by WASM
        global.fetch = vi.fn(async (url, options = {}) => {
            if (!php) return { ok: true, text: async () => "", json: async () => ({}) };

            const u = new URL(url);
            const params = Object.fromEntries(u.searchParams.entries());
            const method = options.method || 'GET';
            const body = options.body ? JSON.parse(options.body) : null;

            const result = await runPhpRequest(php, method, params, body);

            // Console Debug
            if (url.includes('action=fetch_inbox') || url.includes('action=client_msg')) {
                console.log(`[MockFetch] ${method} ${url} ->`, result ? (typeof result === 'string' ? result.substring(0, 100) : 'JSON OBJ') : 'EMPTY');
            }

            return {
                ok: true,
                text: async () => typeof result === 'string' ? result : (result ? JSON.stringify(result) : ""),
                json: async () => typeof result === 'string' ? (result ? JSON.parse(result) : {}) : (result || {})
            };
        });

        // Reset Peer Service State
        peerService.roomId = null;
        peerService.processedMessages = new Set();
        peerService.isHostPolling = false;
    });

    afterEach(() => {
        vi.restoreAllMocks();
        vi.useRealTimers();
    });

    it('runs a complete game flow: Host + 2 Players', async () => {
        if (!php) return;

        // 1. Setup Room State (Conceptually)
        // -------------------
        const ROOM_ID = 'GAME_E2E';
        useQuizStore.getState().setRoom(ROOM_ID, true);

        // 2. Players Join (Simulated via WASM) - PRE-INJECT to avoid race with Host Poll
        // ------------------------------------
        // We ensure DB interactions happen serialized before the Host poll loop starts aggressive fetching
        const r1 = await runPhpRequest(php, 'POST', { action: 'client_msg', room: ROOM_ID }, {
            sender: 'P1', type: 'JOIN', name: 'Alice'
        });
        console.log("Inject P1:", r1);

        const r2 = await runPhpRequest(php, 'POST', { action: 'client_msg', room: ROOM_ID }, {
            sender: 'P2', type: 'JOIN', name: 'Bob'
        });
        console.log("Inject P2:", r2);

        // 3. Host Starts Room (Starts Polling)
        // -------------------
        peerService.startHost(ROOM_ID);

        // Trigger verification poll
        // Use advanceTimersByTime because runAllTimersAsync causes infinite loop due to recursive setTimeout
        await vi.advanceTimersByTimeAsync(2000);

        // Verify Room Created in DB (by checking if 'send' was intercepted or assume success)
        // Store should have ID
        expect(useQuizStore.getState().roomId).toBe(ROOM_ID);
        expect(useQuizStore.getState().isHost).toBe(true);

        // Verify Players in Store
        const players = useQuizStore.getState().players;
        expect(Object.keys(players)).toHaveLength(2);
        expect(players['P1'].name).toBe('Alice');
        expect(players['P2'].name).toBe('Bob');

        // 4. Start Game & Question
        // -------------------
        useQuizStore.getState().startGame();

        const q1 = {
            text: 'What is 2+2?',
            options: ['4', '22', '0', 'NaN'],
            correct: 0
        };
        useQuizStore.getState().setQuestion(q1); // phase -> reading
        expect(useQuizStore.getState().phase).toBe('reading');

        // 4. Players Answer
        // -----------------
        // P1 sends Correct (0)
        // P2 sends Incorrect (1)
        await runPhpRequest(php, 'POST', { action: 'client_msg', room: ROOM_ID }, {
            sender: 'P1', type: 'ANSWER', answer: 0
        });
        await runPhpRequest(php, 'POST', { action: 'client_msg', room: ROOM_ID }, {
            sender: 'P2', type: 'ANSWER', answer: 1
        });

        // Wait for Host to poll and update scores
        await vi.advanceTimersByTimeAsync(4000); // 4s wait (poll interval is rapid but safety margin)

        // Verify Scores
        const p1 = useQuizStore.getState().players['P1'];
        const p2 = useQuizStore.getState().players['P2'];

        expect(p1.score).toBe(100);
        expect(p2.score).toBe(0);

        // 5. Game Over
        // ------------
        useQuizStore.getState().endGame();
        expect(useQuizStore.getState().phase).toBe('gameover');
    });
});
