import { getSwitchById } from '../data/catalog';
import { getLayoutGeometry } from '../data/layouts';
import { AutoPlayPattern, KeyboardConfig, KeyDef } from '../types/keyboard';
import { computeAcousticProfile, hasOwnRecording } from './acousticProfile';
import { getToneBands, KeySize, keyVoice, recordedTail, renderClick, renderScratch, renderStrike, StrikeKind } from './modalSynth';
import { getSwitchVoice } from './switchVoice';

/** [start, duration, time of the impact within the slice], in seconds. */
type Slice = [number, number, number];

interface KeySlices {
  down: Slice;
  up: Slice;
}

interface SpriteManifestEntry {
  file: string;
  alpha: KeySlices[];
  space: KeySlices;
  enter: KeySlices;
  shift: KeySlices;
  backspace: KeySlices;
}

type SpriteManifest = Record<string, SpriteManifestEntry>;

/** Where the alignment marker sits at the head of every sprite (see scripts/build-audio-sprites.mjs). */
const MARKER_SEC = 0.03;
const STRIKE_VARIANTS = 4;
/** The strike model already carries most of a build's tone, so the EQ only needs to lean the recording toward it. */
const EQ_AMOUNT = 0.5;
const MAKEUP = 2.8;

/** MP3 decoders disagree about how much silence they leave at the start, so measure it. */
function measureDecoderDelay(buffer: AudioBuffer): number {
  const data = buffer.getChannelData(0);
  const end = Math.min(data.length, Math.floor(buffer.sampleRate * 0.13));
  let peak = 0;
  for (let i = 1; i < end; i++) if (Math.abs(data[i]) > Math.abs(data[peak])) peak = i;
  return Math.max(0, peak / buffer.sampleRate - MARKER_SEC);
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private analyser: AnalyserNode | null = null;
  private convolver: ConvolverNode | null = null;
  private reverbReturn: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private manifest: SpriteManifest | null = null;
  private manifestPromise: Promise<SpriteManifest | null> | null = null;
  private rawBuffers = new Map<string, ArrayBuffer>();
  private buffers = new Map<string, AudioBuffer>();
  private loadingPacks = new Set<string>();
  private lastIrKey = '';
  private volume = 0.8;
  private muted = false;
  private decoderDelay = new Map<string, number>();
  private strikes = new Map<string, AudioBuffer>();
  private strikeConfig = '';
  private strikeIdx = 0;
  private lastDownAt = 0;
  private autoPlayTimers: number[] = [];

  /** Leaves everything under 0.7 untouched and rounds off peaks above it, so chords never clip. */
  private createSoftCeiling(ctx: AudioContext, input: AudioNode): AudioNode {
    const RANGE = 4;
    const KNEE = 0.7;
    const curve = new Float32Array(8193);
    for (let i = 0; i < curve.length; i++) {
      const x = ((i / (curve.length - 1)) * 2 - 1) * RANGE;
      const a = Math.abs(x);
      const y = a <= KNEE ? a : KNEE + (0.98 - KNEE) * Math.tanh((a - KNEE) / (0.98 - KNEE));
      curve[i] = Math.sign(x) * y;
    }
    const shaper = ctx.createWaveShaper();
    shaper.curve = curve;
    const scale = ctx.createGain();
    scale.gain.value = 1 / RANGE;
    input.connect(scale).connect(shaper);
    return shaper;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.compressor = this.ctx.createDynamicsCompressor();
      // Slow enough to leave the attack of each key alone; it only catches stacked keys.
      this.compressor.threshold.value = -9;
      this.compressor.knee.value = 9;
      this.compressor.ratio.value = 3;
      this.compressor.attack.value = 0.006;
      this.compressor.release.value = 0.09;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.72;

      // Single permanent convolver return bus (eliminates per-keystroke leak!)
      this.convolver = this.ctx.createConvolver();
      this.reverbReturn = this.ctx.createGain();
      this.reverbReturn.gain.value = 1.0;
      this.convolver.connect(this.reverbReturn);
      this.reverbReturn.connect(this.masterGain);

      // The recordings carry some desk rumble. Keys have nothing useful that low, and it muddies thock.
      const rumble = this.ctx.createBiquadFilter();
      rumble.type = 'highpass';
      rumble.frequency.value = 150;
      rumble.Q.value = 0.6;
      this.masterGain.connect(rumble).connect(this.compressor);
      this.createSoftCeiling(this.ctx, this.compressor).connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
      void this.ensureManifest();

      // Decode any raw buffers prefetched before first user gesture
      this.rawBuffers.forEach((ab, packId) => {
        if (!this.buffers.has(packId)) {
          void this.decodeRawPack(packId, ab);
        }
      });
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private async decodeRawPack(packId: string, ab: ArrayBuffer) {
    if (!this.ctx || this.buffers.has(packId)) return;
    try {
      const copy = ab.slice(0);
      const decoded = await this.ctx.decodeAudioData(copy);
      this.decoderDelay.set(packId, measureDecoderDelay(decoded));
      this.buffers.set(packId, decoded);
    } catch {
      // procedural fallback remains active
    }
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

    // Desk and near-wall reflections, then a short diffuse tail that loses its highs first.
    const rate = ctx.sampleRate;
    const len = Math.max(256, Math.floor((rate * decayMs * 1.6) / 1000));
    const ir = ctx.createBuffer(2, len, rate);
    const reflections = [
      [0.0011, 0.5],
      [0.0027, 0.34],
      [0.0049, 0.24],
      [0.0083, 0.15],
    ];
    for (let ch = 0; ch < 2; ch++) {
      const out = ir.getChannelData(ch);
      let low = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const cutoff = (0.22 + brightHint * 0.4) * Math.pow(1 - t, 1.5) + 0.03;
        low += (Math.random() * 2 - 1 - low) * cutoff;
        out[i] = low * Math.exp(-5.5 * t) * (1 - t) * 0.3 * Math.min(1, i / (rate * 0.0015));
      }
      for (const [time, gain] of reflections) {
        const at = Math.floor(rate * time * (ch === 0 ? 1 : 1.19));
        if (at + 1 < len) {
          out[at] += gain * 0.6;
          out[at + 1] += gain * 0.4;
        }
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

  /**
   * Prefetches MP3 bytes silently without spawning an AudioContext until user gesture.
   */
  preloadPack(packId: string) {
    if (this.buffers.has(packId) || this.loadingPacks.has(packId)) return;
    if (this.rawBuffers.has(packId) && this.ctx) {
      void this.decodeRawPack(packId, this.rawBuffers.get(packId)!);
      return;
    }
    this.loadingPacks.add(packId);
    void this.ensureManifest().then(async (manifest) => {
      try {
        const entry = manifest?.[packId];
        if (!entry) return;
        const res = await fetch(entry.file);
        if (!res.ok) return;
        const ab = await res.arrayBuffer();
        this.rawBuffers.set(packId, ab);
        if (this.ctx) {
          await this.decodeRawPack(packId, ab);
        }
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

  getTimeDomainData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser) return false;
    this.analyser.getByteTimeDomainData(target);
    return true;
  }

  private pickSlices(packId: string, code: string): KeySlices | null {
    const entry = this.manifest?.[packId];
    if (!entry) return null;
    if (code === 'Space') return entry.space;
    if (code === 'Enter' || code === 'NumpadEnter') return entry.enter;
    if (code === 'ShiftLeft' || code === 'ShiftRight') return entry.shift;
    if (code === 'Backspace') return entry.backspace;
    // A key always uses the same take, so it keeps its own character from press to press.
    return entry.alpha[Math.floor(keyVoice(code) * entry.alpha.length)] ?? null;
  }

  /** Board resonance for the current build, rendered once per key size and cached until the build changes. */
  private getStrike(ctx: AudioContext, config: KeyboardConfig, size: KeySize, kind: StrikeKind): AudioBuffer {
    const { case: body, plate, mods, switch: sw, keycaps, formFactor } = config;
    const key = JSON.stringify([body.material, body.mount, plate, mods, sw, keycaps.profile, keycaps.material, formFactor]);
    if (key !== this.strikeConfig) {
      this.strikeConfig = key;
      this.strikes.clear();
    }
    this.strikeIdx = (this.strikeIdx + 1 + Math.floor(Math.random() * (STRIKE_VARIANTS - 1))) % STRIKE_VARIANTS;
    return this.cachedBuffer(ctx, `${size}_${kind}_${this.strikeIdx}`, () =>
      renderStrike(config, size, kind, ctx.sampleRate, this.strikeIdx + 1)
    );
  }

  /** Render the strikes for a build ahead of time so the first key after a change isn't late. */
  prepare(config: KeyboardConfig) {
    const ctx = this.ctx;
    if (!ctx) return;
    for (const size of ['small', 'large', 'space'] as const) {
      this.getStrike(ctx, config, size, 'down');
      this.getStrike(ctx, config, size, 'up');
    }
  }

  private cachedBuffer(ctx: AudioContext, key: string, render: () => Float32Array<ArrayBuffer>): AudioBuffer {
    let buf = this.strikes.get(key);
    if (!buf) {
      const data = render();
      buf = ctx.createBuffer(1, data.length, ctx.sampleRate);
      buf.copyToChannel(data, 0);
      this.strikes.set(key, buf);
    }
    return buf;
  }

  private playBuffer(
    ctx: AudioContext,
    buffer: AudioBuffer,
    dest: AudioNode,
    gain: number,
    at: number,
    rate = 1,
    offset = 0,
    duration?: number
  ) {
    const src = ctx.createBufferSource();
    const g = ctx.createGain();
    src.buffer = buffer;
    src.playbackRate.value = rate;
    g.gain.value = gain;
    src.connect(g);
    g.connect(dest);
    src.onended = () => {
      src.disconnect();
      g.disconnect();
    };
    src.start(at, offset, duration);
    return g.gain;
  }

  private panFromKey(keyDef: KeyDef | undefined, totalWidth: number): number {
    if (!keyDef || totalWidth <= 0) return 0;
    const cx = keyDef.x + keyDef.width / 2;
    return Math.max(-0.42, Math.min(0.42, (cx / totalWidth - 0.5) * 0.8));
  }

  private rowPitchFromKey(keyDef: KeyDef | undefined): number {
    if (!keyDef) return 1;
    // Space, Enter, Shift and Backspace have their own recordings, so they need no extra shift.
    if (['Space', 'Enter', 'NumpadEnter', 'ShiftLeft', 'ShiftRight', 'Backspace'].includes(keyDef.code)) return 1;
    if (keyDef.hasStabilizer) return 0.94;
    const row = keyDef.row === 0 ? 1.02 : keyDef.row >= 4 ? 0.98 : 1;
    return row * (0.975 + keyVoice(keyDef.code) * 0.05);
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
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
  }

  /**
   * Quick audition trigger for inspector buttons ("Test Tap", "Test Spacebar", "Test Chord").
   */
  playQuickTest(
    kind: 'alpha' | 'space' | 'chord',
    config: KeyboardConfig,
    onPress?: (code: string) => void,
    onRelease?: (code: string) => void
  ) {
    const layout = getLayoutGeometry(config.layout, config.hasKnob);
    const tap = (code: string, delayMs: number, holdMs = 70) => {
      window.setTimeout(() => {
        const kd = layout.keys.find((k) => k.code === code) ?? layout.keys[0];
        onPress?.(code);
        this.playKeyDown(kd, config);
      }, delayMs);
      window.setTimeout(() => {
        const kd = layout.keys.find((k) => k.code === code) ?? layout.keys[0];
        onRelease?.(code);
        this.playKeyUp(kd, config);
      }, delayMs + holdMs);
    };
    if (kind === 'space') {
      tap('Space', 0, 95);
      tap('Space', 220, 90);
    } else if (kind === 'chord') {
      tap('KeyA', 0, 62);
      tap('KeyS', 110, 62);
      tap('KeyD', 220, 62);
      tap('Space', 340, 88);
    } else {
      tap('KeyJ', 0, 65);
    }
  }

  private triggerStroke(keyDef: KeyDef | undefined, config: KeyboardConfig, isDown: boolean) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.convolver) return;

    const sw = getSwitchById(config.switch.id);
    const ownRecording = hasOwnRecording(sw);
    const profile = computeAcousticProfile(config, { overOwnRecording: ownRecording });
    const layout = getLayoutGeometry(config.layout, config.hasKnob);
    const code = keyDef?.code ?? 'KeyA';
    const isSpace = code === 'Space';
    const isLargeKey = Boolean(keyDef?.hasStabilizer || isSpace);

    this.preloadPack(sw.baseSamplePack);
    this.updateCavityIr(ctx, profile.cavityDecayMs, Math.max(0, (profile.highGainDb + 6) / 16));

    const { warmth } = profile;
    const now = ctx.currentTime;

    const low = ctx.createBiquadFilter();
    // Thock sits around 200-600 Hz. A shelf would lift the desk rumble below that as well.
    low.type = 'peaking';
    low.Q.value = 0.7;
    low.frequency.value = profile.lowFreq;
    low.gain.value = profile.lowGainDb * EQ_AMOUNT * (0.5 + warmth * 0.5);

    const mid = ctx.createBiquadFilter();
    mid.type = 'peaking';
    mid.frequency.value = profile.midFreq * (isSpace ? 0.78 : 1) * (1 - warmth * 0.5);
    mid.Q.value = profile.midQ;
    mid.gain.value = profile.midGainDb * EQ_AMOUNT;

    const high = ctx.createBiquadFilter();
    high.type = 'highshelf';
    high.frequency.value = profile.highFreq;
    high.gain.value = profile.highGainDb * EQ_AMOUNT;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = profile.lowpassHz * (isDown ? 1 : 0.92);
    lp.Q.value = 0.75;

    const panner = ctx.createStereoPanner();
    panner.pan.value = this.panFromKey(keyDef, layout.totalWidth);

    const strokeGain = ctx.createGain();
    // Keys struck in quick succession are struck a little more lightly.
    const nowMs = performance.now();
    const gap = nowMs - this.lastDownAt;
    if (isDown) this.lastDownAt = nowMs;
    const pace = isDown ? 0.86 + 0.14 * Math.min(1, gap / 220) : 1;
    const force = pace * (0.9 + Math.random() * 0.2);
    strokeGain.gain.value = MAKEUP * profile.overallGain * (isDown ? 1 : 0.5) * force;

    // Each part leaves its own mark on the recording, which is shared between several switches.
    const bands = getToneBands(config, { overOwnRecording: ownRecording }).map(({ hz, q, db }) => {
      const f = ctx.createBiquadFilter();
      f.type = 'peaking';
      f.frequency.value = Math.min(hz, ctx.sampleRate * 0.45);
      f.Q.value = q;
      f.gain.value = db;
      return f;
    });
    const recording = bands.reduceRight<AudioNode>((next, f) => (f.connect(next), f), low);

    low.connect(mid);
    mid.connect(high);
    high.connect(lp);
    lp.connect(strokeGain);

    // Dry bus
    const dryGain = ctx.createGain();
    dryGain.gain.value = 1;
    strokeGain.connect(dryGain);
    dryGain.connect(panner);
    panner.connect(this.masterGain);

    // Leak-free wet send into single shared ConvolverNode!
    const wetSend = ctx.createGain();
    wetSend.gain.value = profile.cavityWet * 0.9;
    strokeGain.connect(wetSend);
    wetSend.connect(this.convolver);

    window.setTimeout(() => {
      try {
        bands.forEach((f) => f.disconnect());
        low.disconnect();
        mid.disconnect();
        high.disconnect();
        lp.disconnect();
        strokeGain.disconnect();
        dryGain.disconnect();
        wetSend.disconnect();
        panner.disconnect();
      } catch {
        // already disconnected
      }
    }, 700);

    const humanPitch = 0.993 + Math.random() * 0.014;
    const rate = profile.pitchMult * humanPitch * this.rowPitchFromKey(keyDef);
    const size: KeySize = isSpace ? 'space' : isLargeKey ? 'large' : 'small';
    const kind: StrikeKind = isDown ? 'down' : 'up';

    // 1. The recorded switch
    const buffer = this.buffers.get(sw.baseSamplePack);
    const slices = this.pickSlices(sw.baseSamplePack, code);
    const slice = slices?.[kind];
    let impact = 0;
    if (buffer && slice) {
      impact = slice[2] / rate;
      const start = slice[0] + (this.decoderDelay.get(sw.baseSamplePack) ?? 0);
      // The public-domain takes are sharper spikes with less body, so they need lifting to sound as loud.
      const level = (0.64 - warmth * 0.2) * (sw.dsp.dampening > 0.4 ? 0.6 : 1) * (ownRecording ? 1.5 : 1);
      const gain = this.playBuffer(ctx, buffer, recording, level, now, rate, start, slice[1]);
      const tail = recordedTail(config);
      if (tail < 1) {
        gain.setValueAtTime(level, now + impact + 0.006);
        gain.setTargetAtTime(level * tail, now + impact + 0.006, 0.009);
      }
    }

    // 2. The board ringing underneath it, lined up with the recorded impact.
    //    Carries the sound alone until the recording has loaded.
    const strikeGain = (isDown ? 0.8 + warmth * 0.62 : 0.5 + warmth * 0.2) * (buffer ? (ownRecording ? 0.45 : 1) : 1.8) * (0.9 + Math.random() * 0.2);
    this.playBuffer(ctx, this.getStrike(ctx, config, size, kind), strokeGain, strikeGain, now + impact, 0.99 + Math.random() * 0.02);

    // The scratch, click and bump imitate the switch, so they stay out when it was recorded itself.
    const voice = getSwitchVoice(sw);
    const imitate = !(ownRecording && buffer);
    if (isDown && imitate) {
      const grain = this.cachedBuffer(ctx, `scratch_${size}_${this.strikeIdx}`, () => renderScratch(config, ctx.sampleRate, this.strikeIdx + 1));
      this.playBuffer(ctx, grain, strokeGain, 0.5 * (1 - warmth * 0.5), now + Math.max(0, impact - 0.02));
    }

    // 3. Click mechanism. Click bars snap both ways; a click jacket only on the way down.
    if (imitate && profile.clickBarGain > 0.05) {
      const heavy = !voice.jacket;
      if (isDown || heavy) {
        const variant = Math.floor(Math.random() * 3);
        const click = this.cachedBuffer(ctx, `click_${heavy}_${variant}`, () => renderClick(ctx.sampleRate, variant + 1, heavy, voice));
        const amp = profile.clickBarGain * (isDown ? 0.55 : 0.3) * (heavy ? 1 : 0.5) * force;
        // The snap happens at actuation, just before the key bottoms out.
        this.playBuffer(ctx, click, panner, amp, now + Math.max(0, impact - voice.bumpLead), 0.96 + Math.random() * 0.08);
      }
    }

    // 4. Tactile bump: the stem leg knocking past the leaf on the way down
    if (isDown && imitate && profile.tactileGain > 0.15) {
      const bump = this.getStrike(ctx, config, size, 'up');
      this.playBuffer(ctx, bump, strokeGain, profile.tactileGain * 0.34, now + Math.max(0, impact - voice.bumpLead), 1.1);
    }

    // 5. Stabilizer wire rattle on large stabilized keys: the wire ticking in its housings.
    //    It follows the press by a few milliseconds, so it reads as a second, thinner sound.
    if (isLargeKey && profile.stabRattleGain > 0.04 && this.noiseBuffer) {
      const hits = isSpace ? [0.01, 0.032, 0.058] : [0.012, 0.036];
      for (let i = 0; i < hits.length; i++) {
        const dt = impact + hits[i] + Math.random() * 0.005;
        const ns = ctx.createBufferSource();
        ns.buffer = this.noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = (2300 + i * 700) * (0.9 + Math.random() * 0.2);
        bp.Q.value = 2.4;
        const g = ctx.createGain();
        const amp = profile.stabRattleGain * (isDown ? 2.1 : 1.25) * (isSpace ? 1 : 0.8) * (1 - i * 0.22);
        g.gain.setValueAtTime(amp, now + dt);
        g.gain.exponentialRampToValueAtTime(amp * 0.05, now + dt + 0.022);
        g.gain.linearRampToValueAtTime(0, now + dt + 0.026);
        ns.connect(bp);
        bp.connect(g);
        g.connect(panner);
        ns.onended = () => {
          ns.disconnect();
          bp.disconnect();
          g.disconnect();
        };
        ns.start(now + dt, Math.random() * 0.2);
        ns.stop(now + dt + 0.028);
      }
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
    onDone: () => void,
    pattern: AutoPlayPattern = 'cadence'
  ) {
    this.stopAutoPlay();
    void this.ensureContext();

    const makeWord = (w: string) => w.split('').map((ch) => (ch === ' ' ? 'Space' : `Key${ch.toUpperCase()}`));

    let sequence: string[];
    let baseStepMs: number;
    let jitterMs: number;

    if (pattern === 'fast') {
      sequence = [
        ...makeWord('the quick brown fox jumps over the lazy dog and keeps typing smoothly'),
        'PAUSE_SHORT',
        'Space', 'Space', 'Enter',
        ...makeWord('keebsim sounds incredible'),
        'Enter',
      ];
      baseStepMs = 60;
      jitterMs = 26;
    } else if (pattern === 'stabs') {
      sequence = [
        'Space', 'PAUSE_SHORT', 'Space', 'PAUSE_SHORT', 'Space',
        'PAUSE',
        'Enter', 'PAUSE_SHORT', 'Enter',
        'PAUSE',
        'Backspace', 'PAUSE_SHORT', 'Backspace',
        'PAUSE',
        'ShiftLeft', 'PAUSE_SHORT', 'ShiftRight',
      ];
      baseStepMs = 150;
      jitterMs = 25;
    } else if (pattern === 'slow') {
      sequence = ['KeyA', 'PAUSE_SHORT', 'KeyF', 'PAUSE_SHORT', 'KeyJ', 'PAUSE_SHORT', 'Space', 'PAUSE_SHORT', 'Enter'];
      baseStepMs = 280;
      jitterMs = 30;
    } else {
      sequence = [
        ...makeWord('the quick brown fox jumps over the lazy dog'),
        'PAUSE',
        'Space', 'PAUSE_SHORT', 'Space', 'PAUSE_SHORT', 'Space',
        'PAUSE_SHORT', 'Enter', 'PAUSE_SHORT', 'Backspace', 'PAUSE_SHORT', 'ShiftLeft',
        'PAUSE_SHORT',
        ...makeWord('keebsim sound test'),
        'Enter',
      ];
      baseStepMs = 88;
      jitterMs = 42;
    }

    let elapsed = 60;
    for (const step of sequence) {
      if (step === 'PAUSE') {
        elapsed += 340;
        continue;
      }
      if (step === 'PAUSE_SHORT') {
        elapsed += 200;
        continue;
      }
      const code = step;
      const holdMs = code === 'Space' ? 78 : 50 + Math.random() * 22;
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

      elapsed += code === 'Space' ? baseStepMs * 1.6 : code === 'Enter' ? baseStepMs * 2.2 : baseStepMs + Math.random() * jitterMs;
    }

    const doneTimer = window.setTimeout(() => {
      this.autoPlayTimers = [];
      onDone();
    }, elapsed + 220);
    this.autoPlayTimers.push(doneTimer);
  }
}

export const soundEngine = new SoundEngine();
