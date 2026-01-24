import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from './App';
import React from 'react';

// Mock Config
vi.mock('./config', () => ({
    APP_CONFIG: {
        APP_NAME: 'Test Quiz App'
    }
}));

// Mock Services
vi.mock('./services/peer', () => ({
    peerService: {
        init: vi.fn(),
        join: vi.fn()
    }
}));

vi.mock('./services/audio', () => ({
    audio: {
        playLobbyMusic: vi.fn(),
        stopMusic: vi.fn()
    }
}));

describe('App', () => {
    it('renders Lobby by default', () => {
        render(<App />);
        // Should show "Test Quiz App" from config
        expect(screen.getByText('Test Quiz App')).toBeInTheDocument();
        expect(screen.getByText('Host Game')).toBeInTheDocument();
    });
});
