import '@testing-library/jest-dom';

// Mock AudioContext
window.AudioContext = class {
    createGain() { return { connect: () => { }, gain: { value: 0, setValueAtTime: () => { }, linearRampToValueAtTime: () => { }, exponentialRampToValueAtTime: () => { } } }; }
    createOscillator() { return { type: '', frequency: { setValueAtTime: () => { } }, connect: () => { }, start: () => { }, stop: () => { } }; }
    createBiquadFilter() { return { type: '', frequency: { setValueAtTime: () => { } }, connect: () => { } }; }
    resume() { }
};

// Mock ScrollTo
window.scrollTo = () => { };
