class AudioService {
    constructor() {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.masterGain = this.ctx.createGain();
        this.masterGain.connect(this.ctx.destination);
        this.masterGain.gain.value = 0.3; // Volume control

        this.isMusicPlaying = false;
        this.musicTimeout = null;
        this.cycleTimeout = null;

        // NOTE FREQUENCIES (C4 Base = 261.63)
        this.NOTES = {
            'S': 261.63, 'r': 277.18, 'R': 293.66, 'g': 311.13, 'G': 329.63,
            'm': 349.23, 'M': 369.99, 'P': 392.00, 'd': 415.30, 'D': 440.00,
            'n': 466.16, 'N': 493.88,
            'S2': 523.25, 'r2': 554.37, 'R2': 587.33, 'g2': 622.25, 'G2': 659.25,
            '_': null, '.': 'HOLD'
        };

        // MASSIVE BANDISH LIBRARY (27 Raagas) - RETAINED
        this.BANDISHES = [
            { name: 'Raag Yaman (Evening)', sequence: ['N', '.', 'R', '.', 'G', '.', 'R', 'S', '.', 'N', '.', 'R', 'S', '.', '_', '.'] },
            { name: 'Raag Bhupali (Night)', sequence: ['S', '.', 'R', 'G', '.', 'P', 'D', '.', 'S2', '.', 'D', 'P', 'G', '.', 'R', '.'] },
            { name: 'Raag Bahar (Spring)', sequence: ['n', 'P', 'm', 'P', 'g', 'm', 'n', 'D', '.', 'N', 'S2', '.', 'n', 'P', 'm', 'g'] },
            { name: 'Raag Tilak Kamod', sequence: ['P', 'D', 'm', 'P', 'G', '.', 'R', 'S', '.', 'R', 'm', 'P', 'D', 'm', 'P', 'S2'] },
            { name: 'Raag Shivranjani', sequence: ['S', '.', 'R', 'g', '.', 'P', '.', 'D', '.', 'S2', 'D', 'P', 'g', '.', 'R', '.'] },
            { name: 'Raag Desh', sequence: ['R', 'm', 'P', 'N', 'S2', '.', 'R2', 'n', 'D', 'P', 'm', 'G', 'R', 'G', 'S', '.'] },
            { name: 'Raag Durga', sequence: ['D', 'm', 'P', 'D', 'S2', '.', 'D', '.', 'm', 'P', 'D', 'm', 'R', '.', 'S', '.'] },
            { name: 'Raag Bhimpalasi', sequence: ['n', 'S', 'g', 'M', 'P', '.', 'n', 'S2', '.', 'n', 'D', 'P', 'M', 'g', 'R', 'S'] },
            { name: 'Raag Malkauns', sequence: ['d', 'n', 'S', 'g', '.', 'm', 'd', 'n', 'S2', '.', 'n', 'd', 'm', 'g', 'S', '.'] },
            { name: 'Raag Darbari', sequence: ['S', '.', 'd', 'n', 'P', '.', 'M', 'P', 'g', '.', 'm', 'R', 'S', '.', '_', '.'] },
            { name: 'Raag Bairagi', sequence: ['S', 'r', 'm', 'P', 'n', 'S2', '.', 'n', 'P', 'm', 'r', 'S', '.', '_', 'r', 'S'] },
            { name: 'Raag Ahir Bhairav', sequence: ['S', 'r', 'G', 'm', 'P', '.', 'D', 'n', 'S2', '.', 'n', 'D', 'P', 'm', 'G', 'r'] },
            { name: 'Raag Todi', sequence: ['S', 'r', 'g', 'M', 'd', 'N', 'S2', '.', 'S2', 'N', 'd', 'P', 'M', 'g', 'r', 'S'] },
            { name: 'Raag Puriya Dhanashree', sequence: ['N', 'r', 'G', 'M', 'P', 'd', 'P', '.', 'M', 'G', 'M', 'r', 'G', 'r', 'S', '.'] },
            { name: 'Raag Marwa', sequence: ['D', 'N', 'r', 'G', '.', 'M', 'D', '.', 'N', 'D', 'M', 'G', 'r', '.', 'S', '.'] },
            { name: 'Raag Bihag', sequence: ['N', 'S', 'G', 'm', 'P', 'N', 'S2', '.', 'N', 'D', 'P', 'M', 'G', 'm', 'G', 'S'] },
            { name: 'Raag Shankara', sequence: ['S', 'G', 'P', 'N', 'D', 'S2', 'N', '.', 'P', 'N', 'D', 'S2', 'N', 'P', 'G', 'S'] },
            { name: 'Raag Kafi', sequence: ['S', 'R', 'g', 'm', 'P', 'D', 'n', 'S2', '.', 'n', 'D', 'P', 'm', 'g', 'R', 'S'] },
            { name: 'Raag Khamaj', sequence: ['G', 'm', 'P', 'D', 'N', 'S2', '.', 'n', 'D', 'P', 'm', 'G', 'R', 'S', '_', '.'] },
            { name: 'Raag Asavari', sequence: ['S', 'R', 'm', 'P', 'd', 'S2', '.', 'n', 'd', 'P', 'm', 'g', 'R', 'S', '_', '.'] },
            { name: 'Raag Bhairavi', sequence: ['S', 'r', 'g', 'm', 'P', 'd', 'n', 'S2', '.', 'n', 'd', 'P', 'm', 'g', 'r', 'S'] },
            { name: 'Raag Pilu', sequence: ['P', 'n', 'd', 'P', 'g', 'R', 'N', 'S', 'G', 'm', 'P', 'd', 'P', '.', '_', '.'] },
            { name: 'Raag Hamsadhwani', sequence: ['S', 'R', 'G', 'P', 'N', 'S2', '.', 'N', 'P', 'G', 'R', 'S', '.', 'P', 'N', 'S2'] },
            { name: 'Raag Kalavati', sequence: ['S', 'G', 'P', 'D', 'n', 'S2', '.', 'n', 'D', 'P', 'G', 'S', '.', 'G', 'P', 'D'] },
            { name: 'Raag Vrindavani Sarang', sequence: ['S', 'R', 'm', 'P', 'N', 'S2', '.', 'n', 'P', 'm', 'R', 'S', '.', 'N', 'P', 'm'] },
            { name: 'Raag Madhuwanti', sequence: ['N', 'S', 'g', 'M', 'P', 'N', 'S2', '.', 'N', 'P', 'M', 'g', 'R', 'S', '.', '_'] },
            { name: 'Raag Kedar', sequence: ['S', 'm', '.', 'm', 'P', 'D', 'P', 'M', 'D', 'P', 'm', '.', 'S', 'R', 'S', '.'] }
        ];

        this.currentBandishIndex = 0;
        this.currentNoteIndex = 0;
        this.nextNoteTime = 0;
    }

    resume() {
        if (this.ctx.state === 'suspended') this.ctx.resume();
    }

    getCurrentInfo() {
        return this.BANDISHES[this.currentBandishIndex].name;
    }

    // --- SFX ---
    playCorrect() {
        this.resume();
        this.playTone(880, 'sine', 0.5, 0);
    }
    playWrong() {
        this.resume();
        this.playTone(150, 'sawtooth', 0.4, 0);
    }
    playTone(freq, type, duration, startTime = 0) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime + startTime);
        gain.gain.setValueAtTime(0.5, this.ctx.currentTime + startTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + startTime + duration);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(this.ctx.currentTime + startTime);
        osc.stop(this.ctx.currentTime + startTime + duration);
    }

    // --- MUSIC ENGINE ---
    playLobbyMusic() {
        if (this.isMusicPlaying) return;
        this.ctx.resume();
        this.isMusicPlaying = true;
        this.nextNoteTime = this.ctx.currentTime;
        this.playSequencer();
        this.startRaagaCycle();
    }

    stopMusic() {
        this.isMusicPlaying = false;
        if (this.musicTimeout) clearTimeout(this.musicTimeout);
        if (this.cycleTimeout) clearTimeout(this.cycleTimeout);
    }

    startRaagaCycle() {
        this.cycleTimeout = setTimeout(() => {
            if (!this.isMusicPlaying) return;

            // Random Raaga
            this.currentBandishIndex = Math.floor(Math.random() * this.BANDISHES.length);
            this.currentNoteIndex = 0;

            const btn = document.getElementById('music-btn');
            if (btn) btn.innerText = '🎵 ' + this.getCurrentInfo();

            this.startRaagaCycle();
        }, 15000);
    }

    playMelodyNote(noteKey, time, duration) {
        const freq = this.NOTES[noteKey];
        if (!freq) return;

        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const mainGain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();

        // SINGLE STABLE TONE: Organ/Shehnai Hybrid
        // Matches the "Amazing" sound from before
        osc1.type = 'triangle';
        osc2.type = 'sawtooth';

        osc1.frequency.setValueAtTime(freq, time);
        osc2.frequency.setValueAtTime(freq, time);

        // Slow Attack/Release for Thehrav
        mainGain.gain.setValueAtTime(0, time);
        mainGain.gain.linearRampToValueAtTime(0.25, time + 0.1);
        mainGain.gain.setValueAtTime(0.25, time + duration - 0.1);
        mainGain.gain.linearRampToValueAtTime(0, time + duration);

        // Mix
        const osc1Gain = this.ctx.createGain();
        osc1Gain.gain.value = 0.8; // Mostly Triangle (Smooth)

        const osc2Gain = this.ctx.createGain();
        osc2Gain.gain.value = 0.15; // Hint of Sawtooth (Reed)

        osc1.connect(osc1Gain); osc1Gain.connect(filter);
        osc2.connect(osc2Gain); osc2Gain.connect(filter);

        // LowPass Filter to remove harshness
        filter.type = 'lowpass';
        filter.frequency.value = 1400;

        filter.connect(mainGain);
        mainGain.connect(this.masterGain);

        osc1.start(time); osc2.start(time);
        osc1.stop(time + duration); osc2.stop(time + duration);
    }

    playSequencer() {
        if (!this.isMusicPlaying) return;

        const beatTime = 0.333; // 180 BPM
        const melody = this.BANDISHES[this.currentBandishIndex].sequence;

        let noteKey = melody[this.currentNoteIndex];
        let durationInBeats = 1;

        // Look Ahead for Holds '.'
        let lookAheadIndex = (this.currentNoteIndex + 1) % melody.length;
        while (melody[lookAheadIndex] === '.' && durationInBeats < 8) {
            durationInBeats++;
            lookAheadIndex = (lookAheadIndex + 1) % melody.length;
        }

        if (noteKey !== '.' && noteKey !== '_') {
            this.playMelodyNote(noteKey, this.nextNoteTime, (beatTime * durationInBeats) * 0.95);
        }

        this.nextNoteTime += (beatTime * durationInBeats);
        this.currentNoteIndex = (this.currentNoteIndex + durationInBeats) % melody.length;

        const delayUntilNext = (this.nextNoteTime - this.ctx.currentTime) * 1000;
        const safeDelay = Math.max(delayUntilNext, 100);
        this.musicTimeout = setTimeout(() => this.playSequencer(), safeDelay);
    }
}

export const audio = new AudioService();
