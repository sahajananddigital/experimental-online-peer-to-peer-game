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

    // Persistent UI State
    const { uiState, setUISelection } = useQuizStore();

    // Derived State
    const currentText = currentQuestion?.text || '';
    const isSameQuestion = uiState.forQuestionText === currentText;

    const lastSelected = isSameQuestion ? uiState.lastSelected : null;
    const hasAnswered = lastSelected !== null;



    // Play Sound Effect separately to avoid state locking issues
    useEffect(() => {
        if (phase === 'result' && hasAnswered) {
            if (lastSelected == currentQuestion.correct) {
                audio.playCorrect();
            } else {
                audio.playWrong();
            }
        }
    }, [phase]); // Run only when phase changes to result

    const submitAnswer = (idx) => {
        if (hasAnswered) return;
        peerService.sendAnswer(idx);
        setUISelection(idx, currentText);
        audio.playTone(600, 'sine', 0.1);
    };

    const handleLeave = () => {
        if (confirm("Are you sure you want to leave?")) {
            peerService.sendLeaveRequest();
            useQuizStore.getState().leaveGame();
        }
    };

    // Auto-Redirect on Host Reset
    useEffect(() => {
        // If Host resets the game (phase goes to lobby) while we are in gameover/result
        // Or simply if we are 'joined' but the room state implies a new lobby we aren't part of?
        // Simpler: If the Host clicks "New Game", they disappear. 
        // If Host clicks "Back to Lobby", phase becomes 'lobby'.
        if (phase === 'lobby' && myData?.score > 0) {
            // We were in a game (score > 0), now it's lobby. Host reset!
            useQuizStore.getState().leaveGame();
        }
    }, [phase, myData]);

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
        // Use loose equality to match Store logic
        const isCorrect = lastSelected == currentQuestion.correct;
        return (
            <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className={`flex-grow flex flex-col items-center justify-center ${isCorrect ? 'bg-green-600' : 'bg-red-600'}`}
            >
                <motion.div
                    animate={{ rotate: isCorrect ? [0, 10, -10, 0] : [0, 5, -5, 0] }}
                    className="text-9xl mb-6 filter drop-shadow-lg"
                >
                    {isCorrect ? '✅' : '❌'}
                </motion.div>
                <h1 className="text-5xl font-extrabold mb-4 text-white drop-shadow-md">{isCorrect ? 'Correct!' : 'Wrong'}</h1>
                <div className="text-2xl text-white/90 font-mono bg-black/20 px-6 py-2 rounded-full">
                    {isCorrect ? '+100 pts' : 'Better luck next time'}
                </div>
                <div className="mt-4 text-xl">
                    correct answer: <span className="font-bold text-yellow-300">{currentQuestion.options[currentQuestion.correct]}</span>
                </div>
                {!isCorrect && (
                    <div className="text-sm mt-1 opacity-75">
                        You chose: {currentQuestion.options[lastSelected]}
                    </div>
                )}

            </motion.div>
        );
    };

    const renderLeaderboard = () => (
        <div className="flex-grow flex flex-col items-center justify-center bg-slate-800">
            <h2 className="text-3xl font-bold mb-4">🏆 check the screen!</h2>
            <div className="text-slate-400">Waiting for next round...</div>
        </div>
    );

    const renderGameOver = () => (
        <div className="flex-grow flex flex-col items-center justify-center bg-transparent backdrop-blur-sm">
            <motion.h1
                initial={{ y: -50 }} animate={{ y: 0 }}
                className="text-5xl font-extrabold mb-8 text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-500"
            >
                GAME OVER
            </motion.h1>
            <div className="text-8xl mb-8 animate-bounce">🏁</div>
            <div className="flex flex-col items-center bg-slate-800/80 p-8 rounded-2xl border border-slate-700 shadow-2xl">
                <div className="text-xl text-slate-400 uppercase tracking-widest mb-2">Final Score</div>
                <div className="text-6xl font-mono font-bold text-emerald-400">{myData?.score || 0}</div>
            </div>

            <motion.button
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2 }}
                onClick={() => useQuizStore.getState().leaveGame()}
                className="mt-8 px-8 py-3 bg-white/10 hover:bg-white/20 border border-white/20 rounded-full font-bold text-lg transition-colors"
            >
                Back to Menu
            </motion.button>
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
                        onClick={handleLeave}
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
