// SPEC 20: WebAudio synth, no audio files.
export class Synth {
  private ctx: AudioContext | null = null;
  muted = false;

  /** Create or resume the AudioContext. Call inside a user gesture. */
  resume() {
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx ??= new AC();
      // iOS reports 'interrupted' after a phone lock or call; both need resume() inside a gesture.
      if (this.ctx.state !== 'running' && this.ctx.state !== 'closed') void this.ctx.resume().catch(() => undefined);
    } catch { /* no audio */ }
  }

  /** Release the AudioContext (on exit to setup). */
  close() {
    const c = this.ctx;
    this.ctx = null;
    if (c && c.state !== 'closed') void c.close().catch(() => undefined);
  }

  private get ok() { return !!this.ctx && !this.muted; }

  private tone(freq: number, start: number, dur: number, type: OscillatorType, gain: number) {
    const c = this.ctx!;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(gain, start + 0.005);
    g.gain.setValueAtTime(gain, start + Math.max(0.006, dur - 0.02));
    g.gain.linearRampToValueAtTime(0, start + dur);
    o.connect(g).connect(c.destination);
    o.start(start);
    o.stop(start + dur + 0.01);
  }

  /** 8 ms click. */
  tick() {
    if (!this.ok) return;
    const c = this.ctx!;
    const b = c.createBuffer(1, Math.round(c.sampleRate * 0.008), c.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (1 - i / d.length) * (i % 2 ? 0.6 : -0.6);
    const s = c.createBufferSource();
    const g = c.createGain();
    g.gain.value = 0.25;
    s.buffer = b;
    s.connect(g).connect(c.destination);
    s.start();
  }

  strike() { if (this.ok) this.tone(220, this.ctx!.currentTime, 0.25, 'square', 0.18); }

  solve() {
    if (!this.ok) return;
    const t = this.ctx!.currentTime;
    this.tone(660, t, 0.09, 'sine', 0.3);
    this.tone(990, t + 0.09, 0.09, 'sine', 0.3);
  }

  defused() {
    if (!this.ok) return;
    const t = this.ctx!.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, t + i * 0.12, i === 3 ? 0.5 : 0.14, 'triangle', 0.3));
  }

  /** 1.2 s of white noise through a low-pass falling from 2 kHz to 100 Hz. */
  explosion() {
    if (!this.ok) return;
    const c = this.ctx!;
    const t = c.currentTime;
    const b = c.createBuffer(1, Math.round(c.sampleRate * 1.2), c.sampleRate);
    const d = b.getChannelData(0);
    let seed = 12345;
    for (let i = 0; i < d.length; i++) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; d[i] = (seed / 0x3fffffff - 1) * (1 - i / d.length); }
    const s = c.createBufferSource();
    s.buffer = b;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(2000, t);
    f.frequency.exponentialRampToValueAtTime(100, t + 1.2);
    const g = c.createGain();
    g.gain.value = 0.9;
    s.connect(f).connect(g).connect(c.destination);
    s.start(t);
  }
}
