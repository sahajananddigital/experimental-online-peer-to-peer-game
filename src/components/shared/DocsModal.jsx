import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { APP_CONFIG } from '../../config';

const CONTENT = {
    EN: {
        title: "How to Play",
        host: {
            title: "Host Guide",
            steps: [
                "Click 'Host Game' and share the Invite Link.",
                "Import questions via CSV or use default trivia.",
                "Start Music to cycle through 27 Raagas.",
                "Manage rounds: Question -> Result -> Leaderboard."
            ]
        },
        player: {
            title: "Player Guide",
            steps: [
                "Open the invite link.",
                "Enter your Name and wait.",
                "Answer fast! Tap the correct shape.",
                "Watch the leaderboard."
            ]
        }
    },
    HI: {
        title: "कैसे खेलें (How to Play)",
        host: {
            title: "होस्ट गाइड",
            steps: [
                "'Host Game' पर क्लिक करें और लिंक शेयर करें।",
                "CSV द्वारा प्रश्न आयात करें या डिफ़ॉल्ट का उपयोग करें।",
                "संगीत शुरू करें (27 राग)।",
                "राउंड प्रबंधित करें: प्रश्न -> परिणाम -> लीडरबोर्ड।"
            ]
        },
        player: {
            title: "खिलाड़ी गाइड",
            steps: [
                "आमंत्रण लिंक खोलें।",
                "अपना नाम दर्ज करें और प्रतीक्षा करें।",
                "जल्दी उत्तर दें! सही आकार पर टैप करें।",
                "लीडरबोर्ड देखें।"
            ]
        }
    },
    GU: {
        title: "કેવી રીતે રમવું (How to Play)",
        host: {
            title: "હોસ્ટ માર્ગદર્શિકા",
            steps: [
                "'Host Game' પર ક્લિક કરો અને લિંક શેર કરો.",
                "CSV દ્વારા પ્રશ્નો આયાત કરો.",
                "સંગીત શરૂ કરો (27 રાગ).",
                "રાઉન્ડ મેનેજ કરો: પ્રશ્ન -> પરિણામ -> લીડરબોર્ડ."
            ]
        },
        player: {
            title: "પ્લેયર માર્ગદર્શિકા",
            steps: [
                "આમંત્રણ લિંક ખોલો.",
                "તમારું નામ લખો અને રાહ જુઓ.",
                "ઝડપથી જવાબ આપો! સાચા આકાર પર ટેપ કરો.",
                "લીડરબોર્ડ જુઓ."
            ]
        }
    }
};

export default function DocsModal({ onClose }) {
    const [lang, setLang] = useState('EN');
    const content = CONTENT[lang];

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={onClose}>
            <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-slate-800 border border-slate-700 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div className="p-6 border-b border-slate-700 flex justify-between items-center bg-slate-900/50">
                    <h2 className="text-2xl font-bold text-white">📖 {content.title}</h2>
                    <button onClick={onClose} className="text-slate-400 hover:text-white transition text-2xl">
                        &times;
                    </button>
                </div>

                {/* Lang Switcher */}
                <div className="flex border-b border-slate-700">
                    {['EN', 'HI', 'GU'].map(l => (
                        <button
                            key={l}
                            onClick={() => setLang(l)}
                            className={`flex-1 py-3 text-sm font-bold transition-colors ${lang === l ? 'bg-blue-600/20 text-blue-400 border-b-2 border-blue-500' : 'text-slate-400 hover:bg-slate-700'}`}
                        >
                            {l === 'EN' ? 'English' : l === 'HI' ? 'हिंदी' : 'ગુજરાતી'}
                        </button>
                    ))}
                </div>

                {/* Content */}
                <div className="p-6 overflow-y-auto space-y-8">
                    <div>
                        <h3 className="text-xl font-bold text-emerald-400 mb-4">{content.host.title}</h3>
                        <ul className="space-y-2">
                            {content.host.steps.map((step, i) => (
                                <li key={i} className="flex gap-3 text-slate-300">
                                    <span className="bg-slate-700 w-6 h-6 rounded-full flex items-center justify-center text-xs flex-shrink-0">{i + 1}</span>
                                    <span>{step}</span>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div>
                        <h3 className="text-xl font-bold text-purple-400 mb-4">{content.player.title}</h3>
                        <ul className="space-y-2">
                            {content.player.steps.map((step, i) => (
                                <li key={i} className="flex gap-3 text-slate-300">
                                    <span className="bg-slate-700 w-6 h-6 rounded-full flex items-center justify-center text-xs flex-shrink-0">{i + 1}</span>
                                    <span>{step}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>



                {/* Server Purchase Link */}
                <div className="px-6 py-4 bg-slate-900 border-t border-slate-700 text-center">
                    <p className="text-slate-400 text-sm mb-2">Want your own private game server?</p>
                    <a
                        href={APP_CONFIG.API_PURCHASE_URL}
                        target="_blank"
                        rel="noreferrer"
                        className="text-emerald-400 hover:text-emerald-300 underline font-bold"
                    >
                        Purchase Server
                    </a>
                </div>

                {/* Footer */}
                <div className="p-4 bg-slate-900/50 border-t border-slate-700 text-center">
                    <button
                        onClick={onClose}
                        className="px-8 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold transition"
                    >
                        Close / बंद करें / બંધ કરો
                    </button>
                </div>
            </motion.div>
        </div>
    );
}
