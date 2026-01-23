# Online Peer-to-Peer Quiz v1.0 🚀

**A real-time, serverless quiz platform powered by PeerJS and React.**  
Host interactive quizzes with premium visual flair, custom questions, and a generative Indian Classical music engine.

## 🌟 Key Features

### 🎮 Gameplay
-   **Serverless P2P**: No backend required. The Host's browser acts as the game server.
-   **Host Dashboard**: Live leaderboard, buzzer tracking, and game controls.
-   **Player Experience**: Mobile-responsive UI with haptic-like animations and instant feedback.
-   **Custom Quizzes**: Import your own questions via **CSV**.

### 🎵 Premium Audio Engine
-   **Generative Music**: An intelligent system that composes endlessly changing background music.
-   **27 Raagas**: Features classical scales like *Yaman*, *Darbari*, *Bhairavi*, and *Bhimpalasi*.
-   **Instrument Switching**: Uses synthesized Organ & Shehnai tones with "Thehrav" (meditative sustain).
-   **Auto-Cycling**: Mood changes every 15 seconds.

### 🎨 Premium UI/UX
-   **Visuals**: Animated gradient backgrounds, glassmorphism cards, and confetti effects.
-   **Animations**: Smooth transitions using `framer-motion` for buzzers, results, and leaderboards.

---

## 🚀 Getting Started

### Prerequisites
-   Node.js (v18+)

### Installation
```bash
git clone https://github.com/sahajananddigital/online-peer-to-peer-quiz.git
cd online-peer-to-peer-quiz
npm install
```

### Development
```bash
npm run dev
# Opens http://localhost:5173
```

### Running Tests
We have a comprehensive test suite covering State, Network, and Audio logic.
```bash
npm test
```

### Build for Production
```bash
npm run build
```

---

## 🕹️ How to Play

### As a Host
1.  Open the app and click **"Host Game"**.
2.  **Invite Players**: Click "Copy Invite Link" and share it.
3.  **Music**: Toggle the "Start Music" button to set the vibe (Raaga names are displayed).
4.  **Questions**:
    -   Use default trivia OR
    -   Click **"Import Questions (CSV)"** (Download sample for format).
5.  **Game Flow**: 
    -   *Start Question* -> *Wait for Buzzers* -> *Show Results* -> *Leaderboard*.

### As a Player
1.  Open the invite link on your phone or laptop.
2.  Enter your Name.
3.  Wait for the Host to start.
4.  **Tap Fast!** The first person to tap the correct shape wins the most points.

---

## 🏗️ Architecture

-   **Frontend**: React 19 + Vite
-   **Styling**: Tailwind CSS + Framer Motion
-   **State Management**: Zustand (with Persistence)
-   **Networking**: PeerJS (WebRTC Data Channels)
-   **Audio**: Web Audio API (Oscillators/Gain Nodes, no external assets)

## 📄 License

MIT © Sahajanand Digital
