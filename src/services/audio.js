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
            { name: 'Raag Kedar', sequence: ['S', 'm', '.', 'm', 'P', 'D', 'P', 'M', 'D', 'P', 'm', '.', 'S', 'R', 'S', '.'] },

            // --- SWAMINARAYAN KIRTANS ---
            { name: 'Kirtan: Mare Gher Avjo', sequence: ['S', 'R', 'G', 'G', 'G', '.', 'R', 'G', 'm', 'g', 'R', 'S', '.', 'N', 'S', '.'] },
            { name: 'Kirtan: Re Sagpan Harivar Nu', sequence: ['P', 'P', 'D', 'P', 'm', 'G', 'R', 'G', 'P', '.', 'D', 'P', 'm', 'G', 'R', '.'] },
            { name: 'Kirtan: Sarvopari (Akshar)', sequence: ['S', 'g', 'P', 'd', 'n', 'S2', '.', 'n', 'd', 'P', 'm', 'g', 'R', 'S', '.', '.'] },
            { name: 'Kirtan: Mogro (Phool)', sequence: ['S', 'R', 'm', 'P', 'D', 'n', 'D', 'P', 'm', 'G', 'R', 'S', '.', 'n', 'D', '.'] },
            { name: 'Kirtan: Hari Vina', sequence: ['P', 'n', 'S2', 'G2', 'R2', 'S2', 'n', 'P', 'm', 'P', 'n', 'D', 'P', '.', 'm', 'g'] }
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
        }, 60000);
    }

    playMelodyNote(noteKey, time, duration) {
        const freq = this.NOTES[noteKey];
        if (!freq) return;

        // Rich Organ Synthesis
        // Layer 1: Fundamental (Triangle) - The "Body"
        // Layer 2: Octave Up (Sine) - The "Shine"
        // Layer 3: Sub Octave (Sine) - The "Bass" (Low volume)

        const createOsc = (f, type, vol) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.frequency.setValueAtTime(f, time);
            osc.type = type;
            g.gain.setValueAtTime(0, time);
            // Quick Attack
            g.gain.linearRampToValueAtTime(vol, time + 0.05);
            // Full Sustain with slight fade
            g.gain.setValueAtTime(vol * 0.9, time + duration - 0.1);
            // Smooth Release
            g.gain.linearRampToValueAtTime(0, time + duration + 0.2); // Longer release for reverb feel

            osc.connect(g);
            return { osc, g };
        };

        const layer1 = createOsc(freq, 'triangle', 0.4);
        const layer2 = createOsc(freq * 2, 'sine', 0.05); // Reduced High Shine (was 0.15)
        const layer3 = createOsc(freq / 2, 'triangle', 0.15); // Boosted Bass (was 0.1)

        // TREMOLO (The "Leslie Speaker" effect)
        // LFO modulating the amplitude
        const lfo = this.ctx.createOscillator();
        const lfoGain = this.ctx.createGain();

        lfo.frequency.value = 6.0; // 6Hz wobble
        lfo.type = 'sine';
        lfoGain.gain.value = 800; // Tremolo depth

        // Main filter for warmth - LOWERED CUTOFF
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1200, time); // Lower frequency (was 2000) for softer sound

        // Connect layers to Filter
        layer1.g.connect(filter);
        layer2.g.connect(filter);
        layer3.g.connect(filter);

        filter.connect(this.masterGain);

        // Start All
        [layer1, layer2, layer3].forEach(l => {
            l.osc.start(time);
            l.osc.stop(time + duration + 0.2);
        });
    }

    playSequencer() {
        if (!this.isMusicPlaying) return;

        const beatTime = 0.4; // 150 BPM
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
