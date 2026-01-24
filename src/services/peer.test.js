import { describe, it, expect, vi, beforeEach, afterEach, beforeAll } from 'vitest';
import { peerService } from './peer';
import { useQuizStore } from '../store/quizStore';
import { getPhpInstance, runPhpRequest } from '../test-utils/wasmShim';

// Mock Config
vi.mock('../config', () => ({
    APP_CONFIG: {
        DEFAULT_API_URL: 'https://mock-api.com'
    }
}));

describe('PeerService (Integration with PHP WASM)', () => {
    let php;

    beforeAll(async () => {
        php = await getPhpInstance();
        if (!php) console.warn("PHP WASM not available, skipping integration checks");
    });

    beforeEach(() => {
        useQuizStore.getState().resetGame();

        // Mock global fetch to redirect to WASM
        global.fetch = vi.fn(async (url, options = {}) => {
            if (!php) return { ok: true, json: async () => ({}) };

            const u = new URL(url);
            const params = Object.fromEntries(u.searchParams.entries());
            const method = options.method || 'GET';
            const body = options.body || null;

            const result = await runPhpRequest(php, method, params, body);

            return {
                ok: true,
                text: async () => typeof result === 'string' ? result : JSON.stringify(result),
                json: async () => typeof result === 'string' ? JSON.parse(result) : result
            };
        });

        peerService.roomId = null;
        peerService.isHostPolling = false;
        peerService.isPolling = false;
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('initializes with a random ID', () => {
        useQuizStore.getState().setIdentity(null);
        peerService.init();
        expect(useQuizStore.getState().myId).not.toBeNull();
    });

    it('HOST: creates room and starts polling', async () => {
        if (!php) return; // Skip if no WASM

        const spy = vi.spyOn(peerService, 'pollInboxLoop');

        // intercept fetch to verify actual DB write?
        // Actually, the WASM DB is persistent per-run.
        // We can inspect DB? Or just trust the API response.

        peerService.startHost('ROOM1');

        // Expect 'send' (create room) request
        expect(peerService.isHostPolling).toBe(true);
        expect(peerService.roomId).toBe('ROOM1');

        // Wait for async operations
        await new Promise(r => setTimeout(r, 100));

        expect(global.fetch).toHaveBeenCalledWith(
            expect.stringContaining('action=send&room=ROOM1'),
            expect.anything()
        );
    });

    it('CLIENT: joins room and sends message', async () => {
        if (!php) return;

        // 1. Host creates room first (so join works)
        await runPhpRequest(php, 'POST', { action: 'send', room: 'ROOM2' }, JSON.stringify({ phase: 'lobby' }));

        vi.useFakeTimers();
        peerService.join('ROOM2', 'Bob');

        vi.runAllTimers(); // Trigger join

        expect(global.fetch).toHaveBeenCalledWith(
            expect.stringContaining('action=client_msg'),
            expect.anything()
        );

        vi.useRealTimers();
    });
});
