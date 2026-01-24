import React, { useEffect, useState } from 'react';
import { useQuizStore } from '../../store/quizStore';
import { peerService } from '../../services/peer';
import { audio } from '../../services/audio';
import confetti from 'canvas-confetti';
import DocsModal from '../shared/DocsModal';
import { APP_CONFIG } from '../../config';

const SHAPES = ['▲', '◆', '●', '■'];
const COLORS = ['bg-red-500', 'bg-blue-500', 'bg-yellow-500', 'bg-green-500'];

export default function Dashboard() {
    const { players, phase, currentQuestion, buzzers, timerEnabled, timeLeft, questions } = useQuizStore();
    const [showDocs, setShowDocs] = useState(false);

    useEffect(() => {
        if (phase === 'leaderboard') {
            audio.playCorrect(); // Celebration sound
            confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
        }
    }, [phase]);

    // Timer Logic
    useEffect(() => {
        let interval;
        if (phase === 'reading' && timerEnabled && timeLeft > 0) {
            interval = setInterval(() => {
                useQuizStore.getState().setTimeLeft(timeLeft - 1);
            }, 1000);
        } else if (phase === 'reading' && timerEnabled && timeLeft === 0) {
            // Time's up!
            useQuizStore.getState().showResults();
            audio.playWrong();
            peerService.broadcastState();
        }

        return () => clearInterval(interval);
    }, [phase, timerEnabled, timeLeft]);

    // Initialize default questions if empty
    useEffect(() => {
        if (!questions || questions.length === 0) {
            const DEFAULTS = [
                { text: "Which company created React?", options: ["Google", "Facebook", "Microsoft", "Netflix"], correct: 1 },
                { text: "What does 'CPU' stand for?", options: ["Central Processing Unit", "Computer Personal Unit", "Central Process Unit", "Control Panel Utility"], correct: 0 },
                { text: "Which planet is known as the Red Planet?", options: ["Venus", "Mars", "Jupiter", "Saturn"], correct: 1 }
            ];
            useQuizStore.getState().setQuestions(DEFAULTS);
        }
    }, []);

    const launchQuestion = (idx) => {
        const q = questions[idx];
        useQuizStore.getState().setQuestion(q);
        if (useQuizStore.getState().timerEnabled) {
            useQuizStore.getState().setTimeLeft(useQuizStore.getState().timerDuration);
        }
        peerService.broadcastState();
        audio.playCorrect();
    };

    const handleNext = () => {
        if (phase === 'reading') {
            useQuizStore.getState().showResults();
        } else if (phase === 'result') {
            useQuizStore.getState().showLeaderboard();
        } else if (phase === 'leaderboard') {
            const currentIndex = questions.findIndex(q => q.text === currentQuestion?.text);
            const nextIndex = currentIndex + 1;

            if (nextIndex < questions.length) {
                launchQuestion(nextIndex);
            } else {
                useQuizStore.getState().endGame();
            }
        } else if (phase === 'gameover') {
            useQuizStore.getState().returnToLobby();
        }
        peerService.broadcastState();
    };

    // CSV Logic
    const downloadSampleCSV = () => {
        const headers = "Question,Option1,Option2,Option3,Option4,CorrectIndex(0-3)\n";
        const row1 = "What is the capital of France?,Berlin,London,Paris,Madrid,2\n";
        const row2 = "Which language runs in the browser?,Java,Python,JavaScript,C++,2";
        const blob = new Blob([headers + row1 + row2], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'quiz_sample.csv';
        a.click();
    };

    // Manual Report Download
    const downloadFullReport = () => {
        const playersList = Object.values(players);
        if (playersList.length === 0) return;

        // Headers
        const questionHeaders = questions.map((q, i) => `Q${i + 1}: ${q.text.replace(/,/g, '')}`).join(',');
        const headers = `Rank,Name,Score,Date,${questionHeaders}\n`;

        // Rows
        const rows = playersList
            .sort((a, b) => b.score - a.score)
            .map((p, i) => {
                const dateStr = new Date().toLocaleString();
                // Map answers to text options
                const answersStr = questions.map(q => {
                    const ansIdx = p.history ? p.history[q.text] : undefined;
                    return ansIdx !== undefined ? `"${q.options[ansIdx]}"` : "N/A";
                }).join(',');

                return `${i + 1},${p.name},${p.score},"${dateStr}",${answersStr}`;
            }).join('\n');

        const blob = new Blob([headers + rows], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `QuizReport_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.csv`;
        a.click();
    };

    const handleFileUpload = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (evt) => {
            const text = evt.target.result;
            const lines = text.split('\n');
            const newQuestions = [];

            // Skip header (i=1)
            for (let i = 1; i < lines.length; i++) {
                const line = lines[i].trim();
                if (!line) continue;

                // Simple CSV parse
                // Handle quotes? For now simple split
                const parts = line.split(',');
                if (parts.length >= 6) {
                    const text = parts[0];
                    const options = [parts[1], parts[2], parts[3], parts[4]];
                    const correct = parseInt(parts[5]);
                    if (!isNaN(correct) && correct >= 0 && correct <= 3) {
                        newQuestions.push({ text, options, correct });
                    }
                }
            }

            if (newQuestions.length > 0) {
                useQuizStore.getState().setQuestions(newQuestions);
                alert(`Imported ${newQuestions.length} questions!`);
            } else {
                alert("Failed to parse CSV. Please check the format.");
            }
        };
        reader.readAsText(file);
    };

    return (
        <div className="min-h-screen bg-slate-900 text-white p-6 grid grid-cols-1 md:grid-cols-4 gap-6 font-sans">
            {showDocs && <DocsModal onClose={() => setShowDocs(false)} />}

            {/* Sidebar */}
            <div className="md:col-span-1 bg-slate-800 rounded-xl p-4 border border-slate-700 flex flex-col gap-4">

                {/* Lobby Controls */}
                <div className="flex flex-col gap-2">
                    <div className="flex justify-between items-center">
                        <h3 className="text-xl font-bold text-emerald-400">Settings</h3>
                        <button onClick={() => setShowDocs(true)} className="text-xs bg-slate-700 hover:bg-slate-600 px-2 py-1 rounded border border-slate-600">
                            📖 Docs
                        </button>
                    </div>
                    <button onClick={downloadSampleCSV} className="text-xs text-blue-400 hover:underline text-left">
                        ⬇ Download CSV Sample
                    </button>
                    <label className="cursor-pointer bg-slate-700 hover:bg-slate-600 text-white text-sm py-2 px-3 rounded flex items-center justify-center border border-slate-500">
                        <span>📂 Import Questions (CSV)</span>
                        <input type="file" accept=".csv" className="hidden" onChange={handleFileUpload} />
                    </label>
                </div>

                <h3 className="text-xl font-bold text-emerald-400 mt-4">Players ({Object.keys(players).length})</h3>
                <div className="space-y-2 flex-grow overflow-y-auto max-h-60">
                    {Object.entries(players).sort((a, b) => b[1].score - a[1].score).map(([id, p]) => (
                        <div key={id} className="flex justify-between items-center bg-slate-900 p-3 rounded border border-slate-700">
                            <span className="font-bold truncate w-24">{p.name}</span>
                            <span className="text-blue-400 font-mono">{p.score}</span>
                        </div>
                    ))}
                </div>

                <div className="pt-4 border-t border-slate-700 flex flex-col gap-2">
                    <div className="text-xs text-slate-500">Host ID: {useQuizStore.getState().myId}</div>

                    <button
                        onClick={() => {
                            const url = `${window.location.origin}?join=${useQuizStore.getState().myId}`;
                            navigator.clipboard.writeText(url);
                            alert("Invite link copied to clipboard! Share it with players.");
                        }}
                        className="w-full py-2 bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-400 text-sm rounded border border-emerald-500/30 transition"
                    >
                        🔗 Copy Invite Link
                    </button>
                    <button
                        onClick={() => {
                            if (confirm("Reset game and generate new ID?")) {
                                useQuizStore.getState().resetGame();
                                window.location.reload();
                            }
                        }}
                        className="w-full py-2 bg-red-600/20 hover:bg-red-600/40 text-red-400 text-sm rounded border border-red-500/30 transition"
                    >
                        ⚠ New Game (New ID)
                    </button>

                    <div className="flex gap-2 mb-2">
                        <button
                            onClick={() => useQuizStore.getState().setTimer(!timerEnabled)}
                            className={`flex-grow py-2 text-sm rounded border transition ${timerEnabled ? 'bg-blue-600 border-blue-500' : 'bg-slate-700 border-slate-600 text-slate-400'}`}
                        >
                            {timerEnabled ? '⏱ ON' : '⏱ OFF'}
                        </button>
                        {timerEnabled && (
                            <input
                                type="number"
                                min="5"
                                max="120"
                                className="w-16 bg-slate-700 border border-slate-600 rounded text-center text-white text-sm focus:outline-none focus:border-blue-500"
                                value={useQuizStore.getState().timerDuration}
                                onChange={(e) => useQuizStore.getState().setTimerDuration(parseInt(e.target.value) || 15)}
                                title="Seconds per question"
                            />
                        )}
                    </div>

                    <button
                        onClick={() => {
                            if (!audio.isMusicPlaying) {
                                audio.playLobbyMusic();
                                const btn = document.getElementById('music-btn');
                                if (btn) btn.innerText = '🎵 ' + audio.getCurrentInfo();
                            } else {
                                // Manual Cycle
                                clearTimeout(audio.cycleTimeout);
                                audio.startRaagaCycle();

                                // FORCE NEXT
                                audio.currentBandishIndex = (audio.currentBandishIndex + 1) % audio.BANDISHES.length;
                                audio.currentInstrument = audio.INSTRUMENTS[Math.floor(Math.random() * audio.INSTRUMENTS.length)];
                                audio.currentNoteIndex = 0;

                                const btn = document.getElementById('music-btn');
                                if (btn) btn.innerText = '🎵 ' + audio.getCurrentInfo();
                            }
                        }}
                        id="music-btn"
                        className="w-full py-2 bg-purple-600/20 hover:bg-purple-600/40 text-purple-400 text-sm rounded border border-purple-500/30 transition mb-2"
                    >
                        🎵 Start Music
                    </button>
                    <button
                        onClick={() => {
                            audio.stopMusic();
                            const btn = document.getElementById('music-btn');
                            if (btn) btn.innerText = '🎵 Start Music';
                        }}
                        className="w-full py-2 bg-red-600/20 hover:bg-red-600/40 text-red-400 text-xs rounded border border-red-500/30 transition"
                    >
                        ⏹ Stop Music
                    </button>
                </div>
            </div>

            {/* Main Stage */}
            <div className="md:col-span-3 flex flex-col gap-6">
                {/* Controls */}
                <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 flex justify-between items-center">
                    <div className="text-xl font-bold">{APP_CONFIG.APP_NAME} Control</div>
                    <div className="flex gap-2">


                        {phase !== 'lobby' && (
                            <button
                                onClick={handleNext}
                                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg font-bold transition"
                            >
                                {phase === 'reading' ? 'Show Results' :
                                    phase === 'result' ? 'Show Leaderboard' :
                                        phase === 'leaderboard' ? 'Next Question' :
                                            phase === 'gameover' ? 'Back to Lobby' : 'Next'}
                            </button>
                        )}
                    </div>
                </div>

                {/* Game View */}
                <div className="flex-grow bg-slate-900 rounded-xl border-2 border-slate-700 relative overflow-hidden flex flex-col items-center justify-center p-8 text-center min-h-[400px]">

                    {phase === 'lobby' && (
                        <div className="text-center w-full">
                            <h1 className="text-5xl font-extrabold mb-4 text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400">Waiting to Start...</h1>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8 w-full">
                                {questions && questions.map((q, i) => (
                                    <button key={i} onClick={() => launchQuestion(i)} className="p-4 bg-slate-800 border border-slate-600 hover:border-blue-500 rounded-lg text-sm">
                                        <div className='font-bold text-slate-400 mb-1'>Question {i + 1}</div>
                                        {q.text}
                                    </button>
                                ))}
                                {(!questions || questions.length === 0) && (
                                    <div className="col-span-3 text-slate-500 italic">No questions loaded. Import a CSV!</div>
                                )}
                            </div>
                        </div>
                    )}

                    {(phase === 'reading' || phase === 'result') && currentQuestion && (
                        <div className="w-full max-w-4xl">
                            <h2 className="text-3xl md:text-5xl font-bold mb-12 leading-tight">{currentQuestion.text}</h2>

                            <div className="grid grid-cols-2 gap-4 w-full">
                                {currentQuestion.options.map((opt, i) => (
                                    <div key={i} className={`
                                p-6 rounded-xl text-xl font-bold flex items-center gap-4 transition-all
                                ${phase === 'result' && i !== currentQuestion.correct ? 'opacity-30 grayscale' : COLORS[i]}
                                ${phase === 'result' && i === currentQuestion.correct ? 'ring-4 ring-white scale-105' : ''}
                            `}>
                                        <div className="text-3xl">{SHAPES[i]}</div>
                                        <div className="text-left">{opt}</div>
                                    </div>
                                ))}
                            </div>

                            {phase === 'reading' && (
                                <div className="mt-8 flex flex-col items-center justify-center gap-2">
                                    {timerEnabled && (
                                        <div className="text-3xl font-mono font-bold text-yellow-400 animate-pulse">
                                            {timeLeft}s
                                        </div>
                                    )}
                                    <div className="flex items-center gap-2">
                                        <div className="w-64 h-4 bg-slate-800 rounded-full overflow-hidden">
                                            <div className="h-full bg-blue-500 transition-all duration-300" style={{ width: `${(buzzers.length / Math.max(1, Object.keys(players).length)) * 100}%` }}></div>
                                        </div>
                                        <div className="text-slate-400 font-bold">{buzzers.length} Answers</div>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {phase === 'leaderboard' && (
                        <div className="w-full max-w-2xl">
                            <h2 className="text-4xl font-bold mb-8">🏆 Top Scores</h2>
                            <div className="space-y-4">
                                {Object.values(players)
                                    .sort((a, b) => b.score - a.score)
                                    .slice(0, 5)
                                    .map((p, i) => (
                                        <div key={i} className="flex items-center bg-slate-800 p-4 rounded-xl border border-slate-700 transform transition hover:scale-105">
                                            <div className={`w-12 h-12 flex items-center justify-center rounded-full font-bold text-xl mr-4 ${i === 0 ? 'bg-yellow-500 text-black' : i === 1 ? 'bg-gray-400 text-black' : i === 2 ? 'bg-orange-700 text-white' : 'bg-slate-700'}`}>
                                                {i + 1}
                                            </div>
                                            <div className="text-2xl font-bold flex-grow text-left">{p.name}</div>
                                            <div className="text-2xl font-mono text-emerald-400">{p.score}</div>
                                        </div>
                                    ))
                                }
                            </div>
                        </div>
                    )}

                    {phase === 'gameover' && (
                        <div className="text-center">
                            <h1 className="text-6xl font-extrabold mb-8 text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-500">
                                GAME OVER
                            </h1>
                            <div className="text-9xl mb-8">👑</div>
                            <div className="text-3xl font-bold mb-2">Grand Winner</div>
                            <div className="text-5xl font-extrabold text-white mb-8">
                                {Object.values(players).sort((a, b) => b.score - a.score)[0]?.name || 'Nobody'}
                            </div>
                            <div className="text-xl text-slate-400 mb-6">
                                Score: {Object.values(players).sort((a, b) => b.score - a.score)[0]?.score || 0}
                            </div>

                            <button
                                onClick={downloadFullReport}
                                className="px-8 py-3 bg-emerald-600 hover:bg-emerald-700 rounded-full font-bold text-lg shadow-lg flex items-center gap-2 mx-auto"
                            >
                                ⬇ Download Report (CSV)
                            </button>

                            <button
                                onClick={() => {
                                    if (confirm("Close Room and Cleanup Data? This cannot be undone.")) {
                                        // Delete from Server
                                        peerService.deleteRoom();

                                        // Reset Host
                                        useQuizStore.getState().resetGame();
                                        window.location.reload();
                                    }
                                }}
                                className="mt-6 px-8 py-3 bg-red-600 hover:bg-red-700 rounded-full font-bold text-lg shadow-lg flex items-center gap-2 mx-auto"
                            >
                                🏁 Finish & Close Room
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
