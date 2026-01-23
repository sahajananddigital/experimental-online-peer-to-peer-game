import '@testing-library/jest-dom';
import { vi } from 'vitest';

// Mock Web Audio API
window.AudioContext = vi.fn().mockImplementation(() => ({
    createGain: vi.fn().mockReturnValue({
        connect: vi.fn(),
        gain: {
            value: 0,
            setValueAtTime: vi.fn(),
            linearRampToValueAtTime: vi.fn(),
            exponentialRampToValueAtTime: vi.fn(),
        }
    }),
    createOscillator: vi.fn().mockReturnValue({
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
        frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
        type: 'sine'
    }),
    createBiquadFilter: vi.fn().mockReturnValue({
        connect: vi.fn(),
        frequency: { value: 0 },
        Q: { value: 0 },
        type: 'lowpass'
    }),
    createBuffer: vi.fn().mockReturnValue({
        getChannelData: vi.fn().mockReturnValue(new Float32Array(100))
    }),
    createBufferSource: vi.fn().mockReturnValue({
        buffer: null,
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn()
    }),
    currentTime: 0,
    state: 'running',
    resume: vi.fn(),
    destination: {}
}));

// Mock window.URL for CSV download
window.URL.createObjectURL = vi.fn();
