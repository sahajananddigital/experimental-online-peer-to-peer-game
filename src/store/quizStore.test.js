import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useQuizStore } from './quizStore';

describe('useQuizStore', () => {
    // Reset store before each test
    beforeEach(() => {
        useQuizStore.setState({
            myId: null,
            isHost: false,
            roomId: null,
            name: 'Player',
            phase: 'lobby',
            players: {},
            currentQuestion: null,
            buzzers: [],
            questions: []
        });
    });

    it('should initialize with default values', () => {
        const state = useQuizStore.getState();
        expect(state.phase).toBe('lobby');
        expect(state.players).toEqual({});
        expect(state.buzzers).toEqual([]);
    });

    it('should allow setting identity', () => {
        useQuizStore.getState().setIdentity('host-123');
        expect(useQuizStore.getState().myId).toBe('host-123');
    });

    it('should add a player', () => {
        useQuizStore.getState().addPlayer('p1', 'Alice');
        const players = useQuizStore.getState().players;
        expect(players['p1']).toEqual({ name: 'Alice', score: 0, lastAnswer: null });
    });

    it('should set questions correctly', () => {
        const mockQuestions = [
            { text: 'Q1', options: ['A', 'B'], correct: 0 },
            { text: 'Q2', options: ['C', 'D'], correct: 1 }
        ];
        useQuizStore.getState().setQuestions(mockQuestions);
        expect(useQuizStore.getState().questions).toHaveLength(2);
    });

    it('should handle game flow: Start -> Reading -> Result', () => {
        const q = { text: 'Q1', options: ['A', 'B'], correct: 0 };

        // Host sets question
        useQuizStore.getState().setQuestion(q);

        expect(useQuizStore.getState().phase).toBe('reading');
        expect(useQuizStore.getState().currentQuestion).toEqual(q);

        // Show Results
        useQuizStore.getState().showResults();
        expect(useQuizStore.getState().phase).toBe('result');
    });

    it('should record scores correctly', () => {
        const q = { text: 'Q1', options: ['A', 'B'], correct: 0 }; // Answer A is correct (index 0)
        useQuizStore.getState().setQuestion(q);
        useQuizStore.getState().addPlayer('p1', 'Alice');
        useQuizStore.getState().addPlayer('p2', 'Bob');

        // Alice answers Correctly (0)
        useQuizStore.getState().recordAnswer('p1', 0);

        // Bob answers Incorrectly (1)
        useQuizStore.getState().recordAnswer('p2', 1);

        const players = useQuizStore.getState().players;

        expect(players['p1'].score).toBe(100);
        expect(players['p2'].score).toBe(0);

        // Check buzzers
        expect(useQuizStore.getState().buzzers).toContain('p1');
        expect(useQuizStore.getState().buzzers).toContain('p2');
    });

    it('should prevent double answering', () => {
        const q = { text: 'Q1', options: ['A', 'B'], correct: 0 };
        useQuizStore.getState().setQuestion(q);
        useQuizStore.getState().addPlayer('p1', 'Alice');

        // Answer once
        useQuizStore.getState().recordAnswer('p1', 0);
        expect(useQuizStore.getState().players['p1'].score).toBe(100);

        // Try answering again (should be ignored)
        useQuizStore.getState().recordAnswer('p1', 0);
        expect(useQuizStore.getState().players['p1'].score).toBe(100); // Score shouldn't double
    });

    it('should reset game state', () => {
        useQuizStore.getState().setIdentity('old-id');
        useQuizStore.getState().resetGame();

        const state = useQuizStore.getState();
        expect(state.phase).toBe('lobby');
        expect(state.myId).toBeNull();
        expect(state.players).toEqual({});
    });
});
