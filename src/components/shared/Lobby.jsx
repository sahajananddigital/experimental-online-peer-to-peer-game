import React, { useState } from 'react';
import { useQuizStore } from '../../store/quizStore';
import { peerService } from '../../services/peer';
import DocsModal from './DocsModal';
import { APP_CONFIG } from '../../config';

export default function Lobby() {
    const [name, setName] = useState('');
    const [hostId, setHostId] = useState('');
    const [status, setStatus] = useState('idle'); // idle, connecting, connected, error
    const [showDocs, setShowDocs] = useState(false);
    const myId = useQuizStore(s => s.myId);

    const startHost = () => {
        useQuizStore.getState().setRoom(myId, true);
        useQuizStore.getState().setName('Host');
        // Start listening to the PHP inbox for this room
        peerService.startHost(myId);
    };

    // Auto-fill Host ID from URL and ensure Peer is ready
    React.useEffect(() => {
        // Force init if missing (fixes first-load issue)
        if (!useQuizStore.getState().myId) {
            peerService.init();
        }

        const params = new URLSearchParams(window.location.search);
        const joinId = params.get('join');
        if (joinId) setHostId(joinId);
    }, []);

    const joinGame = () => {
        const cleanId = hostId.trim();
        if (!cleanId) return;

        setStatus('connecting');
        peerService.join(cleanId, name, (success) => {
            if (success) {
                setStatus('connected');
                useQuizStore.getState().setName(name);
            } else {
                setStatus('error');
                setTimeout(() => setStatus('idle'), 3000);
            }
        });
    };

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-slate-900 text-white font-sans p-4 relative">
            {/* Docs Button */}
            <button
                onClick={() => setShowDocs(true)}
                className="absolute top-4 right-4 px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded-full text-sm font-bold shadow-lg transition flex items-center gap-2"
            >
                <span>📖</span> <span className="hidden sm:inline">Docs / मदद</span>
            </button>

            {showDocs && <DocsModal onClose={() => setShowDocs(false)} />}

            <div className="max-w-md w-full bg-slate-800 p-8 rounded-xl shadow-2xl border border-slate-700">
                <h1 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400 mb-8 text-center">
                    {APP_CONFIG.APP_NAME}
                </h1>

                <div className="space-y-6">
                    <div className="bg-slate-900 p-4 rounded-lg text-center relative group">
                        <p className="text-slate-400 text-sm mb-1">Your ID</p>
                        <p className="font-mono text-emerald-400 text-lg break-all">{myId || 'Connecting...'}</p>
                        <button
                            onClick={() => {
                                if (confirm("Generate new ID? This will disconnect you.")) {
                                    useQuizStore.getState().setIdentity(null);
                                    window.location.reload();
                                }
                            }}
                            className="absolute top-2 right-2 text-xs text-slate-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition"
                            title="Reset Identity"
                        >
                            ↻ New ID
                        </button>
                    </div>

                    <div className="flex gap-4">
                        <button
                            onClick={startHost}
                            disabled={!myId}
                            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-bold transition disabled:opacity-50"
                        >
                            Host Game
                        </button>
                    </div>

                    <div className="relative">
                        <div className="absolute inset-0 flex items-center">
                            <div className="w-full border-t border-slate-700"></div>
                        </div>
                        <div className="relative flex justify-center text-sm">
                            <span className="px-2 bg-slate-800 text-slate-400">Or Join</span>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <input
                            className="w-full bg-slate-900 border border-slate-700 p-3 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                            placeholder="Your Name"
                            value={name}
                            onChange={e => setName(e.target.value)}
                        />
                        <input
                            className="w-full bg-slate-900 border border-slate-700 p-3 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                            placeholder="Host ID"
                            value={hostId}
                            onChange={e => setHostId(e.target.value)}
                        />

                        {status === 'error' && (
                            <div className="text-red-400 text-sm text-center font-bold">
                                ❌ Connection Failed. Check ID.
                            </div>
                        )}

                        <button
                            onClick={joinGame}
                            disabled={!myId || !name || !hostId || status === 'connecting'}
                            className={`w-full py-3 rounded-lg font-bold transition disabled:opacity-50 ${status === 'connecting' ? 'bg-yellow-600 animate-pulse' : 'bg-emerald-600 hover:bg-emerald-700'} text-white`}
                        >
                            {status === 'connecting' ? 'Connecting...' : 'Join Game'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
