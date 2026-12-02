import { ExecutionFrame } from '../algorithms/types';

class SoundEngine {
  private ctx: AudioContext | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  private playTone(freq: number, duration = 0.085, gainPeak = 0.045, type: OscillatorType = 'sine') {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  public sonifyFrame(frame: ExecutionFrame | undefined, isMuted: boolean) {
    if (isMuted || !frame) return;

    if (frame.error || frame.nullDerefPulse) {
      this.playTone(130, 0.22, 0.07, 'triangle');
      return;
    }

    // Find active/comparing/swap numeric values
    const activeNodes = frame.nodes.filter(
      (n) => n.state === 'swap' || n.state === 'comparing' || n.state === 'pointer'
    );

    let numericVal = 40;
    let isSwap = false;

    if (activeNodes.length > 0) {
      const target = activeNodes.find((n) => n.state === 'swap') ?? activeNodes[0];
      isSwap = target.state === 'swap';
      const parsed = typeof target.value === 'number' ? target.value : Number(target.value);
      if (Number.isFinite(parsed)) {
        numericVal = parsed;
      }
    } else if (frame.dpGrid) {
      const ptrCell = frame.dpGrid.cells.find((c) => c.state === 'pointer');
      if (ptrCell) numericVal = ptrCell.value * 4;
    }

    // Clamp & map value into clean marimba-like range (220Hz - 740Hz)
    const clamped = Math.max(0, Math.min(100, numericVal));
    const freq = 220 + (clamped / 100) * 520;

    if (isSwap) {
      this.playTone(freq, 0.08, 0.05, 'triangle');
      window.setTimeout(() => this.playTone(freq * 1.25, 0.09, 0.04, 'sine'), 42);
    } else {
      this.playTone(freq, 0.075, 0.035, 'sine');
    }
  }
}

export const soundEngine = new SoundEngine();
