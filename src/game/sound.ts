const MUTE_KEY = "project-beloved/audio-muted";
const MUSIC_GAIN = 0.31;

// The score and short synthesized cues share the same playback and mute state.
export class Sound {
  private ctx: AudioContext | null = null;
  private music?: Promise<void>;
  private foreground = true;
  enabled = false;

  start() {
    let muted = false;
    try {
      muted = localStorage.getItem(MUTE_KEY) === "1";
    } catch {
      // A blocked preference store should not prevent playback.
    }
    this.setEnabled(!muted);
  }

  toggle() {
    this.setEnabled(!this.enabled);
    if (!this.ctx) return;
    try {
      localStorage.setItem(MUTE_KEY, this.enabled ? "0" : "1");
    } catch {
      // The toggle still applies for the current session.
    }
  }

  silence() {
    this.foreground = false;
    this.updateContext();
  }

  wake() {
    this.foreground = true;
    this.updateContext();
  }

  private setEnabled(enabled: boolean) {
    if (enabled && !this.ctx) {
      try {
        this.ctx = new AudioContext();
      } catch {
        return;
      }
    }
    this.enabled = enabled;
    this.updateContext();
    if (enabled && this.ctx) {
      this.music ??= this.playMusic(this.ctx).catch(() => {
        this.music = undefined;
      });
    }
  }

  private updateContext() {
    const ctx = this.ctx;
    if (!ctx || ctx.state === "closed") return;
    const update = this.enabled && this.foreground ? ctx.resume() : ctx.suspend();
    void update.catch(() => {});
  }

  private async playMusic(ctx: AudioContext) {
    const response = await fetch("/audio/garden-steps.mp3");
    if (!response.ok) throw new Error("Could not load the score");
    const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    source.loop = true;
    gain.gain.value = MUSIC_GAIN;
    source.connect(gain).connect(ctx.destination);
    source.start();
  }

  private tone(
    freq: number,
    dur: number,
    level: number,
    at = 0,
    type: OscillatorType = "sine",
    end = freq,
  ) {
    const c = this.ctx;
    if (!this.enabled || !c || c.state !== "running") return;
    const o = c.createOscillator(),
      v = c.createGain(),
      start = c.currentTime + at;
    o.type = type;
    o.frequency.setValueAtTime(freq, start);
    o.frequency.exponentialRampToValueAtTime(end, start + dur);
    v.gain.setValueAtTime(0.0001, start);
    v.gain.exponentialRampToValueAtTime(level, start + 0.006);
    v.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(v);
    v.connect(c.destination);
    o.start(start);
    o.stop(start + dur + 0.01);
    o.onended = () => {
      o.disconnect();
      v.disconnect();
    };
  }
  /** Soft UI confirmation. */
  blip() {
    this.tone(520, 0.08, 0.02);
  }
  jump() {
    this.tone(330, 0.09, 0.018, 0, "triangle", 520);
  }
  land() {
    this.tone(120, 0.08, 0.03, 0, "triangle", 60);
  }
  grab() {
    this.tone(260, 0.05, 0.02, 0, "square", 320);
  }
  throw() {
    this.tone(420, 0.12, 0.018, 0, "triangle", 200);
  }
  bonk() {
    this.tone(700, 0.06, 0.03, 0, "square", 350);
    this.tone(500, 0.08, 0.02, 0.06, "square", 260);
  }
  /** A comic slide-whistle and clunk. New deaths get a little fanfare on top. */
  death(isNew: boolean) {
    this.tone(880, 0.45, 0.03, 0, "triangle", 140);
    this.tone(90, 0.16, 0.05, 0.42, "square", 50);
    if (isNew)
      [0, 0.12, 0.24].forEach((at, i) => this.tone([523, 659, 784][i], 0.16, 0.025, 0.7 + at, "triangle"));
  }
  ding() {
    this.tone(1046, 0.5, 0.025);
    this.tone(1568, 0.4, 0.012, 0.02);
  }
  bell() {
    this.tone(1318, 0.25, 0.02, 0, "triangle");
    this.tone(1318, 0.25, 0.02, 0.3, "triangle");
  }
  warn() {
    this.tone(440, 0.15, 0.02, 0, "square");
    this.tone(440, 0.15, 0.02, 0.3, "square");
  }
  slam() {
    this.tone(70, 0.3, 0.06, 0, "square", 35);
  }
  coo() {
    this.tone(380, 0.18, 0.012, 0, "sine", 300);
    this.tone(340, 0.22, 0.012, 0.22, "sine", 280);
  }
  laugh() {
    [0, 0.14, 0.28, 0.42].forEach((at, i) => this.tone(520 + i * 40, 0.1, 0.02, at, "triangle", 420));
  }
  /** A spring letting go. */
  boing() {
    this.tone(180, 0.22, 0.03, 0, "triangle", 720);
    this.tone(720, 0.12, 0.012, 0.16, "sine", 520);
  }
  /** A magnetized body snapping onto metal. */
  clank() {
    this.tone(1240, 0.05, 0.022, 0, "square", 980);
    this.tone(310, 0.09, 0.03, 0.02, "square", 200);
  }
  /** A socket waking a machine up, or letting it go. */
  power(on: boolean) {
    if (on) {
      this.tone(110, 0.3, 0.02, 0, "sawtooth", 220);
      this.tone(880, 0.06, 0.012, 0.22, "square", 1320);
    } else this.tone(220, 0.35, 0.02, 0, "sawtooth", 70);
  }
  /** A new body property, written down. */
  discover() {
    [0, 0.09, 0.18].forEach((at, i) => this.tone([659, 880, 1175][i], 0.14, 0.02, at, "triangle"));
  }
  speak() {
    this.tone(600, 0.04, 0.012, 0, "triangle", 680);
    this.tone(560, 0.04, 0.012, 0.06, "triangle", 500);
  }
}
