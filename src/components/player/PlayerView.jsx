import React, { useState, useEffect } from 'react';
import { useQuizStore } from '../../store/quizStore';
import { peerService } from '../../services/peer';
import { audio } from '../../services/audio';
import { motion } from 'framer-motion';

const SHAPES = ['▲', '◆', '●', '■'];
const COLORS = ['bg-red-500', 'bg-blue-500', 'bg-yellow-500', 'bg-green-500'];

export default function PlayerView() {
    const { phase, currentQuestion, name } = useQuizStore();
    const myId = useQuizStore(s => s.myId);
    const myData = useQuizStore(s => s.players[myId]);

    const [hasAnswered, setHasAnswered] = useState(false);
    const [lastSelected, setLastSelected] = useState(null);

    // Reset state on new question
    useEffect(() => {
        if (phase === 'reading') {
            setHasAnswered(false);
            setLastSelected(null);
        }
        if (phase === 'result' && hasAnswered) {
            if (lastSelected === currentQuestion.correct) {
                audio.playCorrect();
            } else {
                audio.playWrong();
            }
        }
    }, [phase, currentQuestion]);

    const submitAnswer = (idx) => {
        if (hasAnswered) return;
        peerService.sendAnswer(idx);
        setHasAnswered(true);
        setLastSelected(idx);
        audio.playTone(600, 'sine', 0.1);
    };

    // --- Content Renders ---

    const renderLobby = () => (
        <div className="flex-grow flex flex-col items-center justify-center p-6 text-center">
            <div className="text-6xl mb-6 animate-bounce">⏳</div>
            <h2 className="text-3xl font-bold mb-2">You're in!</h2>
            <p className="text-slate-500">See your name on the big screen?</p>
        </div>
    );

    const renderReading = () => (
        <div className="flex-1 p-4 grid grid-cols-2 gap-4">
            {currentQuestion?.options.map((opt, i) => {
                const isSelected = lastSelected === i;
                const dimStyle = hasAnswered && !isSelected ? 'opacity-30 grayscale scale-95' : '';
                const highlightStyle = isSelected ? 'ring-4 ring-white scale-100 z-10' : '';

                return (
                    <motion.button
                        key={i}
                        disabled={hasAnswered}
                        whileTap={!hasAnswered ? { scale: 0.95 } : {}}
                        onClick={() => submitAnswer(i)}
                        className={`${COLORS[i]} rounded-xl flex flex-col items-center justify-center shadow-lg transition-all duration-300 ${dimStyle} ${highlightStyle}`}
                    >
                        <div className="text-5xl text-white drop-shadow-md mb-2">{SHAPES[i]}</div>
                        {isSelected && <div className="text-white font-bold bg-black/20 px-3 py-1 rounded-full text-sm">Selected</div>}
                    </motion.button>
                );
            })}
        </div>
    );

    const renderResult = () => {
        const isCorrect = lastSelected === currentQuestion.correct;
        return (
            <div className={`flex-grow flex flex-col items-center justify-center ${isCorrect ? 'bg-green-600' : 'bg-red-600'}`}>
                <div className="text-8xl mb-4">{isCorrect ? '✅' : '❌'}</div>
                <h1 className="text-4xl font-extrabold mb-2">{isCorrect ? 'Correct!' : 'Wrong'}</h1>
                <div className="text-xl opacity-80">{isCorrect ? '+100 pts' : 'Better luck next time'}</div>
            </div>
        );
    };

    const renderLeaderboard = () => (
        <div className="flex-grow flex flex-col items-center justify-center bg-slate-800">
            <h2 className="text-3xl font-bold mb-4">🏆 check the screen!</h2>
            <div className="text-slate-400">Waiting for next round...</div>
        </div>
    );

    const renderGameOver = () => (
        <div className="flex-grow flex flex-col items-center justify-center bg-slate-900">
            <h1 className="text-4xl font-extrabold mb-4 text-yellow-400">GAME OVER</h1>
            <div className="text-6xl mb-4">🏁</div>
            <div className="text-2xl">Final Score</div>
            <div className="text-5xl font-mono text-emerald-400 my-4">{myData?.score || 0}</div>
            <p className="text-slate-500">Thanks for playing!</p>
        </div>
    );

    // --- Main Layout ---
    return (
        <div className="flex flex-col h-screen bg-slate-900 text-white">
            {/* Consistent Header */}
            <div className="p-4 bg-slate-800 flex justify-between items-center shadow-md z-10">
                <div className="font-bold text-lg truncate max-w-[150px]">{name}</div>
                <div className="flex gap-2 items-center">
                    <div className="px-4 py-1 bg-blue-600 rounded-full font-bold text-sm">
                        {myData?.score || 0} pts
                    </div>
                    <button
                        onClick={() => useQuizStore.getState().leaveGame()}
                        className="text-xs text-red-400 border border-red-500/50 px-3 py-1 rounded hover:bg-red-500/20 transition"
                    >
                        Leave
                    </button>
                </div>
            </div>

            {/* Dynamic Content */}
            {(phase === 'lobby' || !currentQuestion) && renderLobby()}
            {phase === 'reading' && renderReading()}
            {phase === 'result' && renderResult()}
            {phase === 'leaderboard' && renderLeaderboard()}
            {phase === 'gameover' && renderGameOver()}
        </div>
    );
}
