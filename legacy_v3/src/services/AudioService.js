class AudioService {
    constructor() {
        this.ctx = null;
        this.oscillators = [];
        this.isPlaying = false;
        this.beatInterval = null;
    }

    init() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        }
    }

    toggle() {
        this.init();
        if (this.ctx.state === 'suspended') this.ctx.resume();

        if (this.isPlaying) {
            this.stop();
        } else {
            this.start();
        }
        this.isPlaying = !this.isPlaying;
        return this.isPlaying;
    }

    start() {
        // Bass Drone
        const bass = this.createOscillator(55, 'sawtooth', 0.1);
        const sub = this.createOscillator(27.5, 'sine', 0.3);

        // Beat
        this.beatInterval = setInterval(() => this.playKick(), 500);
        this.oscillators.push(bass, sub);
    }

    stop() {
        this.oscillators.forEach(o => {
            try { o.stop(); } catch (e) { }
        });
        this.oscillators = [];
        if (this.beatInterval) clearInterval(this.beatInterval);
    }

    createOscillator(freq, type, vol) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
        gain.gain.setValueAtTime(vol, this.ctx.currentTime);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        return osc;
    }

    playKick() {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.frequency.setValueAtTime(150, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.5);
        gain.gain.setValueAtTime(0.5, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.5);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.5);
    }
}

export const audioService = new AudioService();
