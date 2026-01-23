import { describe, it, expect, vi, beforeEach } from 'vitest';
import { peerService } from './peer';
import { useQuizStore } from '../store/quizStore';

// Mock PeerJS Module
const mockOn = vi.fn();
const mockConnect = vi.fn();
const mockSend = vi.fn();
const mockDestroy = vi.fn();

vi.mock('peerjs', () => {
    return {
        default: class MockPeer {
            constructor(id) {
                this.id = id || 'test-id';
                this.destroyed = false;
            }
            on = mockOn;
            connect = mockConnect;
            destroy = mockDestroy;
        }
    };
});

describe('PeerService', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        // Reset singleton logic
        peerService.peer = null;
        peerService.connections = [];
    });

    it('should initialize a peer connection', () => {
        // init checks useQuizStore, mock it if needed or rely on default
        // peerService.init() is synchronous in creating 'new Peer()'

        peerService.init();

        expect(peerService.peer).toBeDefined();
        // Verify 'open' listener was attached
        expect(mockOn).toHaveBeenCalledWith('open', expect.any(Function));
    });

    it('should handle incoming connections (Host)', () => {
        peerService.init();

        // Find the 'connection' callback
        const calls = mockOn.mock.calls;
        const connectionCall = calls.find(c => c[0] === 'connection');

        if (connectionCall) {
            const callback = connectionCall[1];
            const mockConn = {
                peer: 'player-1',
                on: vi.fn(),
                open: true,
                send: mockSend
            };

            // Trigger connection
            callback(mockConn);

            expect(peerService.connections).toContain(mockConn);
        } else {
            // Fail if no connection listener
            expect(true).toBe(false);
        }
    });

    it('should broadcast data to all open connections', () => {
        const conn1 = { open: true, send: vi.fn() };
        const conn2 = { open: false, send: vi.fn() }; // Closed, shouldn't send
        const conn3 = { open: true, send: vi.fn() };

        peerService.connections = [conn1, conn2, conn3];

        const payload = { type: 'TEST' };
        peerService.broadcast(payload);

        expect(conn1.send).toHaveBeenCalledWith(payload);
        expect(conn2.send).not.toHaveBeenCalled();
        expect(conn3.send).toHaveBeenCalledWith(payload);
    });
});
