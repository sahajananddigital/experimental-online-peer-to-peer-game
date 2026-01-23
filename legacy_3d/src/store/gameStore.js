import { create } from 'zustand';

export const useGameStore = create((set, get) => ({
    // Identity
    myId: null,
    isHost: false,
    roomId: null,

    // Game State
    phase: 'lobby', // lobby, playing
    players: {}, // id -> { position: [x,y,z], color, name }

    // Actions
    setIdentity: (id) => set({ myId: id }),
    setRoom: (id, isHost) => set({ roomId: id, isHost, phase: 'playing' }),

    // Player Logic
    updatePlayer: (id, data) => set((state) => ({
        players: {
            ...state.players,
            [id]: { ...(state.players[id] || {}), ...data }
        }
    })),

    removePlayer: (id) => set((state) => {
        const newPlayers = { ...state.players };
        delete newPlayers[id];
        return { players: newPlayers };
    }),

    // full state sync (from Host)
    syncState: (serverState) => set({ players: serverState.players })
}));
