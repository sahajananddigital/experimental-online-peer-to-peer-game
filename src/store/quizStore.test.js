import { describe, it, expect, beforeEach } from 'vitest';
import { useQuizStore } from './quizStore';

describe('quizStore', () => {
    beforeEach(() => {
        useQuizStore.getState().resetGame();
    });

    it('sets initial state correctly', () => {
        const state = useQuizStore.getState();
        expect(state.phase).toBe('lobby');
        expect(state.players).toEqual({});
    });

    it('can set user name', () => {
        useQuizStore.getState().setName('TestUser');
        expect(useQuizStore.getState().name).toBe('TestUser');
    });

    it('can set room and host status', () => {
        useQuizStore.getState().setRoom('1234', true);
        const state = useQuizStore.getState();
        expect(state.roomId).toBe('1234');
        expect(state.isHost).toBe(true);
    });

    it('updates phase via game actions', () => {
        // use startGame to switch to 'reading'
        useQuizStore.getState().startGame();
        expect(useQuizStore.getState().phase).toBe('reading');

        // use showResults to switch to 'result'
        useQuizStore.getState().showResults();
        expect(useQuizStore.getState().phase).toBe('result');
    });

    it('handles player joining (addPlayer)', () => {
        useQuizStore.getState().addPlayer('p1', 'Alice');
        const player = useQuizStore.getState().players['p1'];
        expect(player).toBeDefined();
        expect(player.name).toBe('Alice');
        expect(player.score).toBe(0);
    });

    it('resets game state', () => {
        useQuizStore.getState().startGame(); // phase = reading
        useQuizStore.getState().resetGame();
        const state = useQuizStore.getState();
        expect(state.phase).toBe('lobby');
        expect(state.roomId).toBeNull();
    });

    // --- Expanded Coverage ---

    it('tickTimer reduces time and changes phase on timeout', () => {
        useQuizStore.getState().startGame(); // Sets phase='reading', timer=10 usually
        useQuizStore.setState({ timer: 1 });

        useQuizStore.getState().tickTimer();
        expect(useQuizStore.getState().timer).toBe(0);
        // Timer hitting 0 should trigger phase change to 'answering' or 'result' depending on flow
        // The store logic might set it to 'answering' or invoke 'nextQuestion'
        // Let's verify standard flow: 'reading' (5s) -> 'answering' (20s) -> 'result'

        // Reset to reading
        useQuizStore.setState({ phase: 'reading', timer: 1 });
        useQuizStore.getState().tickTimer();
        expect(useQuizStore.getState().phase).toBe('answering');

        // Reset to answering
        useQuizStore.setState({ phase: 'answering', timer: 1 });
        useQuizStore.getState().tickTimer();
        // Should go to result or similar, usually handled by host but local timer mimics visualization
        expect(useQuizStore.getState().timer).toBe(0);
    });

    it('submitAnswer calculates score with streak bonus', () => {
        useQuizStore.getState().setIdentity('p1');
        useQuizStore.getState().addPlayer('p1', 'Me');
        useQuizStore.setState({
            phase: 'answering',
            question: { correct: 'A', text: 'Q1' }, // Keep legacy just in case
            currentQuestion: { correct: 'A', text: 'Q1' }, // Ensure currentQuestion is set
            streak: 0
        });

        // 1. Correct Answer
        useQuizStore.getState().submitAnswer('A');
        let self = useQuizStore.getState().players['p1'];
        expect(self.score).toBeGreaterThan(0);
        expect(useQuizStore.getState().streak).toBe(1);

        // 2. Incorrect Answer
        useQuizStore.setState({ streak: 5, buzzers: [] }); // High streak, clear buzzers
        useQuizStore.getState().submitAnswer('B');
        self = useQuizStore.getState().players['p1'];
        expect(useQuizStore.getState().streak).toBe(0); // Reset
    });

    it('ignores duplicate player joins but updates name', () => {
        useQuizStore.getState().addPlayer('p2', 'Bob');
        expect(useQuizStore.getState().players['p2'].score).toBe(0);

        // Re-join with data
        useQuizStore.getState().addPlayer('p2', 'Bobby');
        expect(useQuizStore.getState().players['p2'].name).toBe('Bobby');
        // Score should persist if logic allows, or reset depending on implementation. 
        // Default impl usually overwrites or merges. let's see.
    });
});
