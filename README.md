# Online Peer-to-Peer Quiz v1.0 🚀

A real-time, serverless quiz platform powered by **PeerJS** and **React**. Host interactive quizzes with visual flair, custom questions, and engaging Generative Music.

## ✨ Features

-   **Serverless P2P**: No backend required. Host's browser acts as the server.
-   **Custom Questions**: Import your own quizzes via **CSV**.
-   **Generative Music Engine**:
    -   **27 Raagas**: Including Yaman, Darbari, Bhairavi, and more.
    -   **Instruments**: Organ/Shehnai Hybrid with realistic sustain.
    -   **Modes**: Auto-cycling playlists every 15 seconds.
-   **Engaging UI**:
    -   Host Dashboard with Leaderboards and Controls.
    -   Player Buzzers with instant feedback.
    -   Confetti and SFX.

## 🛠️ Setup

1.  **Install Dependencies**:
    ```bash
    npm install
    ```
2.  **Start Development Server**:
    ```bash
    npm run dev
    ```
3.  **Build for Production**:
    ```bash
    npm run build
    ```

## 🎮 How to Play

### As a Host
1.  Open the app and click **Start Quiz**.
2.  **Share Invite Link**: Copy the link and send it to players.
3.  **Import Questions**:
    -   Click **Import Questions (CSV)**.
    -   Use the **Download Sample CSV** button to see the format.
    -   Format: `Question, Option1, Option2, Option3, Option4, CorrectIndex(0-3)`.
4.  **Control Music**: Use the music button to toggle playback or see the current Raaga.
5.  **Manage Game**:
    -   **Start Question**: Push a question to all players.
    -   **Show Results**: Reveal the answer.
    -   **Leaderboard**: Show current standings.

### As a Player
1.  Open the invite link.
2.  Enter your **Name**.
3.  Wait for the host to start.
4.  **Answer Fast!** Speed matters.

## 🏗️ Tech Stack

-   **Frontend**: React, Tailwind CSS
-   **State**: Zustand + Persist
-   **Networking**: PeerJS (WebRTC)
-   **Audio**: Web Audio API (Custom Synthesis)

## 📄 License

MIT
