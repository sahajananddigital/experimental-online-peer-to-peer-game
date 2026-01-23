import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export const useQuizStore = create(
    persist(
        (set, get) => ({
            // Identity
            myId: null,
            isHost: false,
            roomId: null,
            name: 'Player',

            // Game State
            phase: 'lobby', // lobby, reading, answering, result, leaderboard
            players: {}, // id -> { name, score, lastAnswer }
            currentQuestion: null, // { text, options, answer }
            currentQuestion: null, // { text, options, answer }
            buzzers: [], // list of ids who answered
            // Timer State
            timerEnabled: false,
            timerDuration: 15,
            timeLeft: 15,

            // Actions
            setIdentity: (id) => set({ myId: id }),
            setRoom: (id, isHost) => set({ roomId: id, isHost }),
            setRoom: (id, isHost) => set({ roomId: id, isHost }),
            setName: (name) => set({ name }),
            setTimer: (enabled) => set({ timerEnabled: enabled }),
            setTimeLeft: (time) => set({ timeLeft: time }),

            // Client UI State (Persist across remounts)
            uiState: { lastSelected: null, forQuestionText: '' },
            setUISelection: (idx, text) => set((state) => ({
                uiState: { lastSelected: idx, forQuestionText: text }
            })),

            // Host Actions
            addPlayer: (id, name) => set((state) => {
                const existing = state.players[id];
                return {
                    players: {
                        ...state.players,
                        [id]: {
                            name,
                            score: existing ? existing.score : 0,
                            lastAnswer: null
                        }
                    }
                };
            }),
            removePlayer: (id) => set((state) => {
                const newPlayers = { ...state.players };
                delete newPlayers[id];
                return { players: newPlayers };
            }),

            questions: [], // Array of { text, options, correct }

            startGame: () => set({ phase: 'reading' }),

            setQuestions: (qs) => set({ questions: qs }),

            setQuestion: (q) => set({
                currentQuestion: q,
                phase: 'reading',
                buzzers: []
            }),

            // Flow Actions
            showResults: () => set({ phase: 'result' }), // Show correct answer
            showLeaderboard: () => set({ phase: 'leaderboard' }), // Show scores
            nextQuestion: () => set({ phase: 'reading', buzzers: [] }), // Next q
            endGame: () => set({ phase: 'gameover' }),
            returnToLobby: () => set({ phase: 'lobby', currentQuestion: null, buzzers: [] }),

            // Reset Actions
            resetGame: () => set((state) => ({
                phase: 'lobby',
                currentQuestion: null,
                buzzers: [],
                players: {},
                // Factory Reset: Clear Identity to force new ID
                myId: null,
                roomId: null,
                isHost: false,
                name: 'Player'
            })),

            leaveGame: () => set({
                myId: null,
                roomId: null,
                isHost: false,
                name: '',
                phase: 'lobby'
            }),

            // Player Actions
            recordAnswer: (playerId, answerIndex) => set((state) => {
                // Only record if we are in answering phase
                if (state.phase !== 'reading') return {};

                // PREVENT DOUBLE SCORING
                if (state.buzzers.includes(playerId)) return {};

                // Check correctness (Host logic) - Use loose equality to handle "1" vs 1
                const isCorrect = answerIndex == state.currentQuestion.correct;
                const points = isCorrect ? 100 : 0;

                return {
                    buzzers: [...state.buzzers, playerId],
                    players: {
                        ...state.players,
                        [playerId]: {
                            ...state.players[playerId],
                            score: (state.players[playerId].score || 0) + points,
                            lastAnswer: answerIndex
                        }
                    }
                };
            }),

            // Sync (Client receives full state)
            syncState: (newState) => set(newState)
        }),
        {
            name: 'mind-sync-storage', // unique name
            storage: createJSONStorage(() => localStorage),
            partialize: (state) => ({
                myId: state.myId,
                isHost: state.isHost,
                roomId: state.roomId,
                name: state.name,
                phase: state.phase,
                players: state.players,
                currentQuestion: state.currentQuestion,
                buzzers: state.buzzers
            }),
        }
    )
);
