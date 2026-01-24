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
            gameStartTime: null,
            phase: 'lobby', // lobby, reading, answering, result, leaderboard
            players: {}, // id -> { name, score, lastAnswer }
            currentQuestion: null, // { text, options, answer }
            buzzers: [], // list of ids who answered
            // Timer State
            timerEnabled: false,
            timerDuration: 15,
            timeLeft: 15,
            timer: 15,
            streak: 0,

            // Actions
            setIdentity: (id) => set({ myId: id }),
            setRoom: (roomId, isHost = false) => {
                set({
                    roomId,
                    isHost,
                    players: {}, // Reset state
                    buzzers: [],
                    phase: 'lobby',
                    currentQuestion: null,
                    scores: {}
                });
            },
            setName: (name) => set({ name }),
            setTimer: (enabled) => set({ timerEnabled: enabled }),
            setTimerDuration: (sec) => set({ timerDuration: sec }),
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

            startGame: () => {
                set({ phase: 'reading', gameStartTime: Date.now() });
            },

            setQuestions: (qs) => set({ questions: qs }),

            setQuestion: (q) => {
                set({
                    currentQuestion: q,
                    phase: 'reading',
                    buzzers: []
                });
            },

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

            // Client submits answer -> Host records it via network
            // For testing store logic, we can allow self-recording if offline or test mode?
            // Actually `submitAnswer` usually triggers network call, then Host calls `recordAnswer`.
            // Let's add `submitAnswer` as a helper that just simulates local logic or simply rename `recordAnswer` to `submitAnswer`?
            // `recordAnswer` logic (lines 99-130) handles score updates.
            // Let's alias `submitAnswer` for user convenience or implement it.

            submitAnswer: (answerIndex) => {
                const state = get();
                // In real app, this sends network request.
                // In store test, we want to verify score calculation logic which happens in `recordAnswer`
                // So let's have `submitAnswer` call `recordAnswer` for the current user.
                if (state.myId) {
                    get().recordAnswer(state.myId, answerIndex);
                }
            },

            recordAnswer: (playerId, answerIndex) => set((state) => {
                // Only record if we are in answering phase
                if (state.phase !== 'reading' && state.phase !== 'answering') {
                    return {};
                }

                // PREVENT DOUBLE SCORING
                if (state.buzzers.includes(playerId)) {
                    return {};
                }

                if (!state.currentQuestion) {
                    return {};
                }

                // Check correctness (Host logic) - Use loose equality to handle "1" vs 1
                const isCorrect = answerIndex == state.currentQuestion.correct;
                const points = isCorrect ? (100 + (state.streak || 0) * 10) : 0; // Bonus Logic

                return {
                    buzzers: [...state.buzzers, playerId],
                    streak: isCorrect ? (state.streak || 0) + 1 : 0,
                    players: {
                        ...state.players,
                        [playerId]: {
                            ...state.players[playerId],
                            score: (state.players[playerId].score || 0) + points,
                            lastAnswer: answerIndex,
                            history: {
                                ...(state.players[playerId].history || {}),
                                [state.currentQuestion.text]: answerIndex
                            }
                        }
                    }
                };
            }),

            tickTimer: () => set((state) => {
                if (state.timer <= 0) return {};
                const newTime = state.timer - 1;

                if (newTime === 0) {
                    if (state.phase === 'reading') return { timer: 0, phase: 'answering' };
                    return { timer: 0 };
                }
                return { timer: newTime };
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
