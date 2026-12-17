"use client";

import type { StarTier } from "@/types/game";

/**
 * 纯 Web Audio API 合成的篮球选秀夜音效引擎（零外部资源加载失败风险）
 */
class ArenaSoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    startOffset: number,
    duration: number,
    type: OscillatorType = "triangle",
    volume = 0.14,
    slideToFreq?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(slideToFreq, now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playBoxShake() {
    this.playTone(130, 0, 0.12, "sine", 0.15, 220);
    this.playTone(170, 0.14, 0.12, "sine", 0.17, 290);
    this.playTone(240, 0.28, 0.16, "triangle", 0.18, 420);
  }

  playCoinFlip() {
    this.playTone(987.77, 0, 0.1, "sine", 0.12, 1318.5);
    this.playTone(1318.5, 0.12, 0.1, "sine", 0.11, 1567.98);
    this.playTone(1567.98, 0.26, 0.28, "triangle", 0.14);
  }

  playReveal(stars: StarTier) {
    if (stars === 5) {
      // 5星传奇金色号角大三和弦
      this.playTone(523.25, 0, 0.18, "sawtooth", 0.11);
      this.playTone(659.25, 0.08, 0.22, "sawtooth", 0.11);
      this.playTone(783.99, 0.16, 0.28, "triangle", 0.15);
      this.playTone(1046.5, 0.24, 0.65, "triangle", 0.18);
      this.playTone(1318.5, 0.3, 0.55, "sine", 0.12);
      this.playTone(1567.98, 0.36, 0.6, "sine", 0.1);
      return;
    }

    if (stars === 4) {
      // 4星炫彩紫琶音
      this.playTone(440, 0, 0.15, "triangle", 0.13);
      this.playTone(554.37, 0.09, 0.18, "triangle", 0.14);
      this.playTone(659.25, 0.18, 0.35, "sine", 0.15);
      this.playTone(880, 0.24, 0.42, "sine", 0.12);
      return;
    }

    if (stars === 3) {
      this.playTone(392, 0, 0.14, "triangle", 0.12);
      this.playTone(523.25, 0.1, 0.26, "sine", 0.13);
      return;
    }

    // 2星清脆短促音
    this.playTone(329.63, 0, 0.14, "sine", 0.11);
    this.playTone(392, 0.09, 0.2, "sine", 0.11);
  }

  playReactionPop() {
    this.playTone(620, 0, 0.08, "sine", 0.06, 860);
  }
}

export const soundEngine = new ArenaSoundEngine();
