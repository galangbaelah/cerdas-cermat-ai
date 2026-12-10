/**
 * AUDIO ALERTS & SOUND SYNTHESIS FOR CERDAS CERMAT
 * Uses native Web Audio API with DynamicsCompressor limiter for high clarity and loud output
 */

class SoundEffects {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private unlockBound = false;
  public enabled: boolean = true;
  public volumeLevel: number = 1.0;

  constructor() {
    this.bindAudioUnlock();
  }

  private bindAudioUnlock() {
    if (this.unlockBound || typeof window === 'undefined') return;
    this.unlockBound = true;

    const unlock = () => {
      try {
        const ctx = this.ensureContextOnly();
        if (ctx && ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }
      } catch {
        // Ignore unlock errors
      }
    };

    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  }

  private ensureContextOnly(): AudioContext | null {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.setValueAtTime(-10, this.ctx.currentTime);
        this.compressor.knee.setValueAtTime(12, this.ctx.currentTime);
        this.compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
        this.compressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
        this.compressor.release.setValueAtTime(0.12, this.ctx.currentTime);

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(Math.max(0.1, Math.min(1.35, this.volumeLevel * 1.25)), this.ctx.currentTime);

        this.compressor.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
      }
    }
    return this.ctx;
  }

  private getOutputChain(): { ctx: AudioContext; destination: AudioNode } | null {
    const ctx = this.ensureContextOnly();
    if (!ctx) return null;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (this.masterGain) {
      this.masterGain.gain.setValueAtTime(Math.max(0.1, Math.min(1.35, this.volumeLevel * 1.25)), ctx.currentTime);
    }
    return { ctx, destination: this.compressor || ctx.destination };
  }

  /**
   * Loud, crisp, resonant chime for incoming answers (cuts clearly through chat/speaker audio)
   */
  public playSuccessDing() {
    if (!this.enabled) return;
    try {
      const chain = this.getOutputChain();
      if (!chain) return;
      const { ctx, destination } = chain;
      const now = ctx.currentTime;

      // Primary bright harmonic layer (D6 -> A6 -> D7)
      const primaryOsc = ctx.createOscillator();
      const primaryGain = ctx.createGain();
      primaryOsc.type = 'triangle';
      primaryOsc.frequency.setValueAtTime(1174.66, now);        // D6
      primaryOsc.frequency.setValueAtTime(1760.0, now + 0.065); // A6
      primaryOsc.frequency.setValueAtTime(2349.32, now + 0.13); // D7

      primaryGain.gain.setValueAtTime(0.001, now);
      primaryGain.gain.linearRampToValueAtTime(0.75, now + 0.02);
      primaryGain.gain.setValueAtTime(0.7, now + 0.14);
      primaryGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.54);

      primaryOsc.connect(primaryGain);
      primaryGain.connect(destination);
      primaryOsc.start(now);
      primaryOsc.stop(now + 0.56);

      // Crystal overtone layer for crisp bell ring on laptop/phone speakers
      const sparkleOsc = ctx.createOscillator();
      const sparkleGain = ctx.createGain();
      sparkleOsc.type = 'sine';
      sparkleOsc.frequency.setValueAtTime(2349.32, now);        // D7
      sparkleOsc.frequency.setValueAtTime(2637.02, now + 0.065); // E7
      sparkleOsc.frequency.setValueAtTime(3520.0, now + 0.13);  // A7

      sparkleGain.gain.setValueAtTime(0.001, now);
      sparkleGain.gain.linearRampToValueAtTime(0.42, now + 0.025);
      sparkleGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.48);

      sparkleOsc.connect(sparkleGain);
      sparkleGain.connect(destination);
      sparkleOsc.start(now);
      sparkleOsc.stop(now + 0.5);
    } catch {
      // Audio context might be restricted before first gesture
    }
  }

  /**
   * Loud Classic Cerdas Cermat Buzzer Sound (Rebutan / Time's up)
   */
  public playBuzzer() {
    if (!this.enabled) return;
    try {
      const chain = this.getOutputChain();
      if (!chain) return;
      const { ctx, destination } = chain;
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const subOsc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.setValueAtTime(270, now + 0.16);

      subOsc.type = 'square';
      subOsc.frequency.setValueAtTime(170, now);
      subOsc.frequency.setValueAtTime(135, now + 0.16);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.75, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.005, now + 0.5);

      osc.connect(gain);
      subOsc.connect(gain);
      gain.connect(destination);

      osc.start(now);
      subOsc.start(now);
      osc.stop(now + 0.52);
      subOsc.stop(now + 0.52);
    } catch {
      // Ignore
    }
  }

  /**
   * Loud Warning chime for Trap / Trick Question
   */
  public playTrapAlert() {
    if (!this.enabled) return;
    try {
      const chain = this.getOutputChain();
      if (!chain) return;
      const { ctx, destination } = chain;
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(784.0, now);       // G5
      osc.frequency.setValueAtTime(1046.5, now + 0.09); // C6
      osc.frequency.setValueAtTime(784.0, now + 0.18);  // G5

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.72, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.004, now + 0.42);

      osc.connect(gain);
      gain.connect(destination);

      osc.start(now);
      osc.stop(now + 0.44);
    } catch {
      // Ignore
    }
  }
}

export const soundEffects = new SoundEffects();

/**
 * Text-to-Speech (TTS) using Web Speech API with Indonesian voice support at max volume
 */
export function speakText(text: string, onEnd?: () => void) {
  if (typeof window === 'undefined' || !window.speechSynthesis) return;

  window.speechSynthesis.cancel();

  const cleanText = text
    .replace(/^(?:[A-E]\.\s+)/i, '')
    .replace(/[—–-]/g, ', ')
    .trim();

  const utterance = new SpeechSynthesisUtterance(cleanText || text);
  utterance.lang = 'id-ID';
  utterance.volume = 1.0;
  utterance.rate = 1.06;
  utterance.pitch = 1.02;

  // Try to find an Indonesian voice
  const voices = window.speechSynthesis.getVoices();
  const idVoice = voices.find((v) => v.lang.includes('id') || v.lang.includes('ID'));
  if (idVoice) {
    utterance.voice = idVoice;
  }

  if (onEnd) {
    utterance.onend = onEnd;
    utterance.onerror = onEnd;
  }

  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking() {
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
}
