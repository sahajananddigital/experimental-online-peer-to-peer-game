# Online Peer-to-Peer Quiz v1.0 🚀

**A real-time, serverless quiz platform powered by PeerJS and React.**  
Host interactive quizzes with premium visual flair, custom questions, and a generative Indian Classical music engine.

## 🌟 Key Features

### 🎮 Gameplay
-   **Hybrid P2P**: Uses a lightweight PHP relay for state synchronization.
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

### 🛠️ Architecture (Hybrid P2P)
-   **Frontend**: React 19 + Vite (Hosted on GitHub Pages)
-   **Backend**: Minimal PHP API (`quiz-api.php`) for signaling and state synchronization.
-   **Data Sync**: Polling-based architecture (Logic in `peer.js` + `quiz-api.php`).
-   **Audio**: Web Audio API (Oscillators/Gain Nodes, no external assets).

---

## 🚀 Getting Started

### Prerequisites
-   Node.js (v18+)
-   A PHP Server (Apache/Nginx/XAMPP) for `quiz-api.php`.

### Installation
```bash
git clone https://github.com/sahajananddigital/online-peer-to-peer-quiz.git
cd online-peer-to-peer-quiz
npm install
```

### Backend Setup (Crucial!)
1.  Create a file named `quiz-api.php` on your PHP server (e.g., `https://your-site.com/quiz-api.php`).
2.  Copy the code from [BACKEND_SETUP.md](./BACKEND_SETUP.md).
3.  Update `src/services/peer.js` to point to your API URL.

### Development
```bash
npm run dev
# Opens http://localhost:5173
```

## 📄 License

MIT © Sahajanand Digital
