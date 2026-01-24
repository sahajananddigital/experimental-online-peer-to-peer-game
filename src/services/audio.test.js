import { describe, it, expect, vi, beforeEach } from 'vitest';
import { audio } from './audio';

describe('AudioService', () => {
    beforeEach(() => {
        audio.stopMusic();

        // Manually replace ctx with a fresh spy-enabled mock
        audio.ctx = {
            state: 'running',
            createGain: vi.fn(() => ({
                connect: vi.fn(),
                gain: {
                    value: 0,
                    setValueAtTime: vi.fn(),
                    linearRampToValueAtTime: vi.fn(),
                    exponentialRampToValueAtTime: vi.fn()
                }
            })),
            createOscillator: vi.fn(() => ({
                type: '',
                frequency: { setValueAtTime: vi.fn() },
                connect: vi.fn(),
                start: vi.fn(),
                stop: vi.fn()
            })),
            createBiquadFilter: vi.fn(() => ({
                type: '',
                frequency: { setValueAtTime: vi.fn() },
                connect: vi.fn()
            })),
            resume: vi.fn(),
            destination: {}
        };

        // We must re-create masterGain because it depends on ctx
        audio.masterGain = audio.ctx.createGain();

        vi.clearAllMocks();
    });

    it('should initialize with audio context', () => {
        expect(audio.ctx).toBeDefined();
        expect(audio.masterGain).toBeDefined();
    });

    it('should resume context on interaction', () => {
        // Force state to suspended so resume() is called
        Object.defineProperty(audio.ctx, 'state', { value: 'suspended', configurable: true, writable: true });
        audio.resume();
        expect(audio.ctx.resume).toHaveBeenCalled();
    });

    it('should create oscillator when playTone is called', () => {
        // Reset state for normal operations
        Object.defineProperty(audio.ctx, 'state', { value: 'running', configurable: true, writable: true });
        audio.playTone(440, 'sine', 1);
        expect(audio.ctx.createOscillator).toHaveBeenCalled();
        expect(audio.ctx.createGain).toHaveBeenCalled();
    });

    it('should play "Correct" sound effect', () => {
        const spy = vi.spyOn(audio, 'playTone');
        // Resume logic might be called, ensure it doesn't block if suspended check exists
        Object.defineProperty(audio.ctx, 'state', { value: 'suspended', configurable: true, writable: true });

        audio.playCorrect();
        expect(audio.ctx.resume).toHaveBeenCalled();
        expect(spy).toHaveBeenCalledWith(880, 'sine', 0.5, 0);
    });

    it('should toggle lobby music state', () => {
        expect(audio.isMusicPlaying).toBe(false);

        // Mock playSequencer to avoid infinite loop in test
        vi.spyOn(audio, 'playSequencer').mockImplementation(() => { });
        vi.spyOn(audio, 'startRaagaCycle').mockImplementation(() => { });

        audio.playLobbyMusic();
        expect(audio.isMusicPlaying).toBe(true);

        audio.stopMusic();
        expect(audio.isMusicPlaying).toBe(false);
    });
});
