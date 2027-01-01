import { getSwitchById } from '../data/catalog';
import { getLayoutGeometry } from '../data/layouts';
import { KeyboardConfig, KeyDef } from '../types/keyboard';
import { computeAcousticProfile } from './acousticProfile';

interface SpriteManifestEntry {
  file: string;
  alphaDown: [number, number][];
  alphaUp: [number, number][];
  spaceDown: [number, number];
  spaceUp: [number, number];
  enterDown: [number, number];
  enterUp: [number, number];
  shiftDown: [number, number];
  shiftUp: [number, number];
  backspaceDown: [number, number];
  backspaceUp: [number, number];
}

type SpriteManifest = Record<string, SpriteManifestEntry>;

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private analyser: AnalyserNode | null = null;
  private convolver: ConvolverNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private manifest: SpriteManifest | null = null;
  private manifestPromise: Promise<SpriteManifest | null> | null = null;
  private buffers = new Map<string, AudioBuffer>();
  private loadingPacks = new Set<string>();
  private lastIrKey = '';
  private volume = 0.8;
  private muted = false;
  private alphaIdx = 0;
  private autoPlayTimers: number[] = [];

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -10;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 4;
      this.compressor.attack.value = 0.002;
      this.compressor.release.value = 0.08;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.72;

      this.convolver = this.ctx.createConvolver();

      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
      void this.ensureManifest();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const len = Math.floor(ctx.sampleRate * 0.25);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  private updateCavityIr(ctx: AudioContext, decayMs: number, brightHint: number) {
    if (!this.convolver) return;
    const key = `${Math.round(decayMs / 8)}_${Math.round(brightHint * 10)}`;
    if (key === this.lastIrKey) return;
    this.lastIrKey = key;

    const len = Math.max(256, Math.floor((ctx.sampleRate * decayMs) / 1000));
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const out = ir.getChannelData(ch);
      let prev = 0;
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, 2.7);
        const white = Math.random() * 2 - 1;
        prev = prev * (0.68 - brightHint * 0.25) + white * (0.32 + brightHint * 0.25);
        out[i] = prev * env * 0.55;
      }
    }
    this.convolver.buffer = ir;
  }

  async ensureManifest(): Promise<SpriteManifest | null> {
    if (this.manifest) return this.manifest;
    if (!this.manifestPromise) {
      this.manifestPromise = fetch('/audio/packs/manifest.json')
        .then((r) => (r.ok ? (r.json() as Promise<SpriteManifest>) : null))
        .then((m) => {
          this.manifest = m;
          return m;
        })
        .catch(() => null);
    }
    return this.manifestPromise;
  }

  preloadPack(packId: string) {
    if (this.buffers.has(packId) || this.loadingPacks.has(packId)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.loadingPacks.add(packId);
    void this.ensureManifest().then(async (manifest) => {
      try {
        const entry = manifest?.[packId];
        if (!entry) return;
        const res = await fetch(entry.file);
        if (!res.ok) return;
        const ab = await res.arrayBuffer();
        const decoded = await ctx.decodeAudioData(ab);
        this.buffers.set(packId, decoded);
      } catch {
        // fallback synth remains active
      } finally {
        this.loadingPacks.delete(packId);
      }
    });
  }

  setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.015);
    }
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.015);
    }
  }

  getFrequencyData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser) return false;
    this.analyser.getByteFrequencyData(target);
    return true;
  }

  private pickSlice(packId: string, code: string, isDown: boolean): [number, number] | null {
    const entry = this.manifest?.[packId];
    if (!entry) return null;
    if (code === 'Space') return isDown ? entry.spaceDown : entry.spaceUp;
    if (code === 'Enter' || code === 'NumpadEnter') return isDown ? entry.enterDown : entry.enterUp;
    if (code === 'ShiftLeft' || code === 'ShiftRight') return isDown ? entry.shiftDown : entry.shiftUp;
    if (code === 'Backspace') return isDown ? entry.backspaceDown : entry.backspaceUp;
    const pool = isDown ? entry.alphaDown : entry.alphaUp;
    if (!pool.length) return null;
    const idx = this.alphaIdx % pool.length;
    if (isDown) this.alphaIdx = (this.alphaIdx + 1) % pool.length;
    return pool[idx];
  }

  private panFromKey(keyDef: KeyDef | undefined, totalWidth: number): number {
    if (!keyDef || totalWidth <= 0) return 0;
    const cx = keyDef.x + keyDef.width / 2;
    return Math.max(-0.42, Math.min(0.42, ((cx / totalWidth) - 0.5) * 0.8));
  }

  playKeyDown(keyDef: KeyDef | undefined, config: KeyboardConfig) {
    this.triggerStroke(keyDef, config, true);
  }

  playKeyUp(keyDef: KeyDef | undefined, config: KeyboardConfig) {
    this.triggerStroke(keyDef, config, false);
  }

  playKnobDetent() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1650, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.018);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.025);
  }

  private triggerStroke(keyDef: KeyDef | undefined, config: KeyboardConfig, isDown: boolean) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.convolver) return;

    const sw = getSwitchById(config.switch.id);
    const profile = computeAcousticProfile(config);
    const layout = getLayoutGeometry(config.layout, config.hasKnob);
    const code = keyDef?.code ?? 'KeyA';
    const isSpace = code === 'Space';
    const isLargeKey = Boolean(keyDef?.hasStabilizer || isSpace);

    this.preloadPack(sw.baseSamplePack);
    this.updateCavityIr(ctx, profile.cavityDecayMs, Math.max(0, (profile.highGainDb + 6) / 16));

    const now = ctx.currentTime;

    // Filter chain shared by sample + mechanical layers
    const low = ctx.createBiquadFilter();
    low.type = 'lowshelf';
    low.frequency.value = profile.lowFreq;
    low.gain.value = profile.lowGainDb;

    const mid = ctx.createBiquadFilter();
    mid.type = 'peaking';
    mid.frequency.value = profile.midFreq * (isSpace ? 0.78 : 1);
    mid.Q.value = profile.midQ;
    mid.gain.value = profile.midGainDb;

    const high = ctx.createBiquadFilter();
    high.type = 'highshelf';
    high.frequency.value = profile.highFreq;
    high.gain.value = profile.highGainDb;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = profile.lowpassHz * (isDown ? 1 : 0.92);
    lp.Q.value = 0.75;

    const panner = ctx.createStereoPanner();
    panner.pan.value = this.panFromKey(keyDef, layout.totalWidth);

    const strokeGain = ctx.createGain();
    const humanGain = 0.9 + Math.random() * 0.2;
    strokeGain.gain.value = profile.overallGain * (isDown ? 0.95 : 0.42) * humanGain;

    low.connect(mid);
    mid.connect(high);
    high.connect(lp);
    lp.connect(strokeGain);

    // Dry + Cavity wet mix
    const dryGain = ctx.createGain();
    dryGain.gain.value = 1.0 - profile.cavityWet * 0.35;
    strokeGain.connect(dryGain);
    dryGain.connect(panner);

    const wetGain = ctx.createGain();
    wetGain.gain.value = profile.cavityWet * (isDown ? 0.85 : 0.3);
    strokeGain.connect(this.convolver);
    this.convolver.connect(wetGain);
    wetGain.connect(panner);

    panner.connect(this.masterGain);

    const humanPitch = 0.975 + Math.random() * 0.05;
    const sizePitch = isSpace ? 0.84 : isLargeKey ? 0.93 : 1;
    const rate = profile.pitchMult * humanPitch * sizePitch * (isDown ? 1 : 1.09);

    // 1. Base recorded sample (if decoded)
    const buffer = this.buffers.get(sw.baseSamplePack);
    const slice = this.pickSlice(sw.baseSamplePack, code, isDown);
    if (buffer && slice) {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.playbackRate.value = rate;
      const g = ctx.createGain();
      g.gain.value = isDown ? 1.15 : 0.82;
      src.connect(g);
      g.connect(low);
      src.start(now, slice[0], Math.min(slice[1], Math.max(0.02, buffer.duration - slice[0])));
    } else {
      // Immediate crisp procedural fallback so first tap always sounds great
      this.synthFallbackBody(ctx, low, now, rate, isDown, isSpace);
    }

    // 2. PE Switch Pad marbly mid-pop transient
    if (isDown && profile.pePopGain > 0.01) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const baseF = (isSpace ? 440 : 620) * (0.94 + Math.random() * 0.12) * profile.pitchMult;
      osc.frequency.setValueAtTime(baseF * 1.45, now);
      osc.frequency.exponentialRampToValueAtTime(baseF * 0.62, now + 0.024);
      g.gain.setValueAtTime(profile.pePopGain * 0.5, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
      osc.connect(g);
      g.connect(low);
      osc.start(now);
      osc.stop(now + 0.036);
    }

    // 3. Click-bar / click-jacket crisp snap
    if (profile.clickBarGain > 0.05 && this.noiseBuffer) {
      const delay = isDown ? 0.002 : 0.004;
      const ns = ctx.createBufferSource();
      ns.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = (isDown ? 4200 : 4900) * (0.92 + Math.random() * 0.16);
      bp.Q.value = 2.6;
      const g = ctx.createGain();
      const amp = profile.clickBarGain * (isDown ? 0.65 : 0.34);
      g.gain.setValueAtTime(amp, now + delay);
      g.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.016);
      ns.connect(bp);
      bp.connect(g);
      g.connect(panner);
      ns.start(now + delay);
      ns.stop(now + delay + 0.02);
    }

    // 4. Tactile bump micro-thump
    if (isDown && profile.tactileGain > 0.15) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(290 * profile.pitchMult, now);
      osc.frequency.exponentialRampToValueAtTime(115, now + 0.019);
      g.gain.setValueAtTime(profile.tactileGain * 0.22, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
      osc.connect(g);
      g.connect(low);
      osc.start(now);
      osc.stop(now + 0.025);
    }

    // 5. Case metallic ping (Aluminum Tray / un-force-broken)
    if (isDown && profile.pingGain > 0.03) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(profile.pingFreq * (0.98 + Math.random() * 0.04), now);
      g.gain.setValueAtTime(profile.pingGain * 0.18, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
      osc.connect(g);
      g.connect(panner);
      osc.start(now);
      osc.stop(now + 0.1);
    }

    // 6. Stabilizer wire rattle on large stabilized keys
    if (isLargeKey && profile.stabRattleGain > 0.04 && this.noiseBuffer) {
      const hits = isSpace ? [0.008, 0.022, 0.038] : [0.01, 0.024];
      for (let i = 0; i < hits.length; i++) {
        const dt = hits[i] + Math.random() * 0.005;
        const ns = ctx.createBufferSource();
        ns.buffer = this.noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = (2900 + i * 750) * (0.9 + Math.random() * 0.2);
        bp.Q.value = 5.5;
        const g = ctx.createGain();
        const amp = profile.stabRattleGain * (isSpace ? 0.42 : 0.26) * (1 - i * 0.22);
        g.gain.setValueAtTime(amp, now + dt);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dt + 0.018);
        ns.connect(bp);
        bp.connect(g);
        g.connect(panner);
        ns.start(now + dt);
        ns.stop(now + dt + 0.022);
      }
    }
  }

  private synthFallbackBody(
    ctx: AudioContext,
    dest: AudioNode,
    now: number,
    rate: number,
    isDown: boolean,
    isSpace: boolean
  ) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    const f = (isSpace ? 175 : 260) * rate;
    osc.frequency.setValueAtTime(f * 1.5, now);
    osc.frequency.exponentialRampToValueAtTime(f * 0.45, now + 0.04);
    g.gain.setValueAtTime(isDown ? 0.55 : 0.28, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
    osc.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + 0.055);

    if (this.noiseBuffer) {
      const ns = ctx.createBufferSource();
      ns.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = (isSpace ? 1100 : 1900) * rate;
      bp.Q.value = 1.6;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(isDown ? 0.48 : 0.22, now);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
      ns.connect(bp);
      bp.connect(ng);
      ng.connect(dest);
      ns.start(now);
      ns.stop(now + 0.032);
    }
  }

  stopAutoPlay() {
    this.autoPlayTimers.forEach((id) => window.clearTimeout(id));
    this.autoPlayTimers = [];
  }

  startAutoPlay(
    getConfig: () => KeyboardConfig,
    onPress: (code: string) => void,
    onRelease: (code: string) => void,
    onDone: () => void
  ) {
    this.stopAutoPlay();
    void this.ensureContext();

    // Realistic sound test cadence: phrase + triple space + Enter + Backspace + Shift
    const sequence = [
      ...'the quick brown fox jumps over the lazy dog'
        .split('')
        .map((ch) =>
          ch === ' ' ? 'Space' : `Key${ch.toUpperCase()}`
        ),
      'PAUSE',
      'Space', 'PAUSE_SHORT', 'Space', 'PAUSE_SHORT', 'Space',
      'PAUSE_SHORT', 'Enter', 'PAUSE_SHORT', 'Backspace', 'PAUSE_SHORT', 'ShiftLeft',
      'PAUSE_SHORT',
      ...'keebsim'.split('').map((ch) => `Key${ch.toUpperCase()}`),
      'Space',
      ...'sound'.split('').map((ch) => `Key${ch.toUpperCase()}`),
      'Space',
      ...'test'.split('').map((ch) => `Key${ch.toUpperCase()}`),
      'Enter',
    ];

    let elapsed = 80;
    for (const step of sequence) {
      if (step === 'PAUSE') {
        elapsed += 360;
        continue;
      }
      if (step === 'PAUSE_SHORT') {
        elapsed += 200;
        continue;
      }
      const code = step;
      const holdMs = code === 'Space' ? 78 : 52 + Math.random() * 24;
      const downTimer = window.setTimeout(() => {
        const cfg = getConfig();
        const layout = getLayoutGeometry(cfg.layout, cfg.hasKnob);
        const keyDef = layout.keys.find((k) => k.code === code) ?? layout.keys[0];
        onPress(code);
        this.playKeyDown(keyDef, cfg);
      }, elapsed);
      const upTimer = window.setTimeout(() => {
        const cfg = getConfig();
        const layout = getLayoutGeometry(cfg.layout, cfg.hasKnob);
        const keyDef = layout.keys.find((k) => k.code === code) ?? layout.keys[0];
        onRelease(code);
        this.playKeyUp(keyDef, cfg);
      }, elapsed + holdMs);
      this.autoPlayTimers.push(downTimer, upTimer);

      elapsed += code === 'Space' ? 145 : code === 'Enter' ? 230 : 88 + Math.random() * 44;
    }

    const doneTimer = window.setTimeout(() => {
      this.autoPlayTimers = [];
      onDone();
    }, elapsed + 220);
    this.autoPlayTimers.push(doneTimer);
  }
}

export const soundEngine = new SoundEngine();
