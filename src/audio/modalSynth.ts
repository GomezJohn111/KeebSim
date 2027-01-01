import { getSwitchById } from '../data/catalog';
import { KeyboardConfig } from '../types/keyboard';

/**
 * Modal synthesis of the board itself.
 *
 * The recordings capture one keyboard. What changes between builds is how the struck parts ring:
 * keycap, plate and case each have a handful of resonant modes with their own pitch and decay.
 * An impact is a short force pulse driving those modes, so this renders that pulse and the
 * damped modes it excites into a small buffer that is layered under the recording.
 */

export type StrikeKind = 'down' | 'up';
export type KeySize = 'small' | 'large' | 'space';

export interface Mode {
  hz: number;
  /** Seconds for the mode to fall by 60 dB. */
  t60: number;
  gain: number;
}

interface PlateAcoustics {
  hz: number;
  t60: number;
  gain: number;
}

const PLATE: Record<KeyboardConfig['plate'], PlateAcoustics> = {
  aluminum: { hz: 1120, t60: 0.07, gain: 0.5 },
  brass: { hz: 1420, t60: 0.11, gain: 0.58 },
  'carbon-fiber': { hz: 1330, t60: 0.055, gain: 0.52 },
  fr4: { hz: 780, t60: 0.05, gain: 0.5 },
  polycarbonate: { hz: 520, t60: 0.058, gain: 0.54 },
  pom: { hz: 430, t60: 0.06, gain: 0.58 },
};

const CASE: Record<KeyboardConfig['case']['material'], PlateAcoustics> = {
  aluminum: { hz: 290, t60: 0.12, gain: 0.46 },
  polycarbonate: { hz: 255, t60: 0.08, gain: 0.56 },
  acrylic: { hz: 285, t60: 0.1, gain: 0.54 },
  wood: { hz: 262, t60: 0.085, gain: 0.66 },
  abs: { hz: 340, t60: 0.08, gain: 0.48 },
};

/** Frequency ratios for a stiff rectangular panel. Inharmonic, which is what stops it sounding like a tone. */
const PANEL_RATIOS = [1, 1.47, 2.09, 2.56, 3.14];
/** Ratios of a free bar, used for metallic case ping. */
const BAR_RATIOS = [1, 2.756, 5.404];

const CAP_HEIGHT: Record<KeyboardConfig['keycaps']['profile'], number> = {
  cherry: 1,
  oem: 1.14,
  sa: 1.48,
  xda: 0.96,
  'low-profile': 0.62,
};

export function getBoardModes(config: KeyboardConfig, size: KeySize, kind: StrikeKind): Mode[] {
  const { mods, keycaps } = config;
  const modes: Mode[] = [];
  const foam = mods.caseFoam;
  const isUp = kind === 'up';

  // Keycap: a small shell. Taller and wider shells ring lower; ABS is livelier than PBT.
  const abs = keycaps.material === 'abs';
  const sizeDrop = size === 'space' ? 0.42 : size === 'large' ? 0.72 : 1;
  const capHz = ((abs ? 2650 : 2180) * sizeDrop) / Math.pow(CAP_HEIGHT[keycaps.profile], 0.75);
  const capT60 = (abs ? 0.03 : 0.02) * (size === 'space' ? 1.7 : 1);
  [1, 1.62, 2.38].forEach((r, i) =>
    modes.push({ hz: capHz * r * (isUp ? 1.12 : 1), t60: capT60 / Math.sqrt(r), gain: (isUp ? 0.5 : 0.34) / (i + 1) / Math.pow(CAP_HEIGHT[keycaps.profile], 1.4) })
  );

  // Plate: takes the bottom-out directly. Foam against it shortens the ring.
  const plate = PLATE[config.plate];
  const plateDamp = (mods.plateFoam ? 0.55 : 1) * (mods.peSwitchPad ? 0.85 : 1) * (config.case.mount === 'gasket' ? 0.88 : 1);
  // Soft plates flex as a whole. Their upper modes hardly speak.
  const rolloff = config.plate === 'pom' || config.plate === 'polycarbonate' ? 1.5 : 0.8;
  PANEL_RATIOS.forEach((r, i) =>
    modes.push({
      hz: plate.hz * r * (size === 'space' ? 0.86 : 1),
      t60: (plate.t60 * plateDamp) / Math.pow(r, 0.9),
      gain: (plate.gain * (isUp ? 0.55 : 1)) / Math.pow(i + 1, rolloff),
    })
  );

  // PE pad: a taut film under the switches that adds the "marble" pop around 1.3-2 kHz.
  //     A soft plate or a tall, heavy cap lands too gently to excite it, so the pop gives way to thock.
  if (mods.peSwitchPad && !isUp) {
    const pop = { aluminum: 1, brass: 1, 'carbon-fiber': 1, fr4: 0.9, polycarbonate: 0.55, pom: 0.34 }[config.plate];
    const g = pop / CAP_HEIGHT[keycaps.profile];
    modes.push({ hz: size === 'space' ? 980 : 1340, t60: 0.024, gain: 0.44 * g });
    modes.push({ hz: size === 'space' ? 1510 : 2060, t60: 0.016, gain: 0.24 * g });
  }

  // Case: the hollow body, and where thock lives. Foam and tape shorten its ring far more than they quieten
  // the first hit, which is why a stuffed board sounds deep and dry rather than thin.
  const body = CASE[config.case.material];
  const foamDamp = { none: 1, eva: 0.62, poron: 0.52, silicone: 0.34 }[foam];
  const mount = { gasket: 0.84, top: 0.9, tray: 1.1 }[config.case.mount];
  const slim = config.formFactor === 'low-profile' ? 1.5 : 1;
  const tape = 1 - mods.tapeModLayers * 0.05;
  PANEL_RATIOS.slice(0, 4).forEach((r, i) =>
    modes.push({
      hz: body.hz * r * slim * tape,
      t60: (body.t60 * (0.35 + foamDamp * 0.65)) / Math.pow(r, 0.7),
      gain: (body.gain * mount * (0.74 + foamDamp * 0.26) * (isUp ? 0.3 : 1) * (size === 'space' ? 1.45 : 1)) / (i * 0.7 + 1),
    })
  );

  // Metal ping: bare aluminum rings like a bar unless something breaks the contact.
  if (config.case.material === 'aluminum') {
    const ping =
      0.085 *
      { gasket: 0.35, top: 0.8, tray: 1.5 }[config.case.mount] *
      { none: 1, eva: 0.3, poron: 0.22, silicone: 0.1 }[foam] *
      (mods.forceBreak ? 0.1 : 1);
    if (ping > 0.004) {
      BAR_RATIOS.forEach((r, i) => modes.push({ hz: 835 * r, t60: 0.34 / (1 + i * 0.8), gain: ping / (i + 1) }));
    }
  }

  return modes;
}

/** Small deterministic generator so a given variant always renders the same way. */
export function seededRandom(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * How long the plastic parts stay in contact. Soft parts touch for longer, which rolls off the
 * highs at the source rather than through a filter.
 */
export function contactMs(config: KeyboardConfig, kind: StrikeKind): number {
  const sw = getSwitchById(config.switch.id);
  let ms = kind === 'up' ? 0.26 : 0.34;
  ms *= 1 + sw.dsp.dampening * 3.2;
  if (config.switch.lubed) ms *= 1.28;
  if (config.plate === 'pom') ms *= 1.5;
  if (config.plate === 'polycarbonate') ms *= 1.32;
  if (config.mods.plateFoam) ms *= 1.1;
  ms *= Math.sqrt(CAP_HEIGHT[config.keycaps.profile]);
  if (config.plate === 'brass') ms *= 0.86;
  if (config.keycaps.material === 'pbt') ms *= 1.08;
  return ms;
}

export function renderStrike(
  config: KeyboardConfig,
  size: KeySize,
  kind: StrikeKind,
  sampleRate: number,
  seed: number
): Float32Array<ArrayBuffer> {
  const rand = seededRandom(seed * 7919 + (kind === 'up' ? 31 : 7) + size.length * 101);
  const modes = getBoardModes(config, size, kind);
  const longest = Math.min(0.32, Math.max(...modes.map((m) => m.t60)) * 0.9);
  const len = Math.ceil(sampleRate * Math.max(0.05, longest));
  const out = new Float32Array(len);

  // Force pulse: a half-sine contact with a little surface roughness in it.
  const pulseLen = Math.max(4, Math.round((contactMs(config, kind) / 1000) * sampleRate * 2));
  const rough = config.switch.lubed ? 0.16 : 0.34;
  const pulse = new Float32Array(pulseLen);
  for (let i = 0; i < pulseLen; i++) {
    const w = Math.sin((Math.PI * (i + 0.5)) / pulseLen);
    pulse[i] = (w * w * (1 - rough + rough * (rand() * 2 - 1) * 1.6)) / pulseLen;
  }

  for (const mode of modes) {
    if (mode.hz > sampleRate * 0.45) continue;
    // Each strike lands slightly off-centre, which shifts the balance between modes.
    const gain = mode.gain * (0.78 + rand() * 0.44);
    const w = (2 * Math.PI * mode.hz * (0.988 + rand() * 0.024)) / sampleRate;
    const r = Math.exp(-6.908 / (mode.t60 * sampleRate));
    const a1 = 2 * r * Math.cos(w);
    const a2 = -r * r;
    const drive = gain * Math.sin(w); // unit-gain impulse response for a two-pole resonator
    let y1 = 0;
    let y2 = 0;
    for (let i = 0; i < len; i++) {
      const y = (i < pulseLen ? pulse[i] * drive : 0) + a1 * y1 + a2 * y2;
      y2 = y1;
      y1 = y;
      out[i] += y;
    }
  }

  const fade = Math.floor(len * 0.25);
  for (let i = 0; i < fade; i++) out[len - 1 - i] *= i / fade;
  return out;
}

/** A click bar or click jacket: a thin steel or plastic leaf snapping against the housing. */
export function renderClick(sampleRate: number, seed: number, heavy: boolean): Float32Array<ArrayBuffer> {
  const rand = seededRandom(seed * 131 + (heavy ? 5 : 3));
  const len = Math.ceil(sampleRate * 0.03);
  const out = new Float32Array(len);
  const partials = heavy
    ? [[3350, 0.014, 1], [5230, 0.01, 0.8], [7900, 0.006, 0.55], [10400, 0.004, 0.3]]
    : [[4150, 0.009, 1], [6480, 0.007, 0.7], [9100, 0.004, 0.45]];
  for (const [hz, t60, gain] of partials) {
    const w = (2 * Math.PI * hz * (0.985 + rand() * 0.03)) / sampleRate;
    const phase = rand() * 0.6;
    const g = gain * (0.8 + rand() * 0.4);
    for (let i = 0; i < len; i++) {
      const t = i / sampleRate;
      const attack = Math.min(1, t / 0.00012);
      out[i] += g * attack * Math.exp((-6.908 * t) / t60) * Math.sin(w * i + phase);
    }
  }
  for (let i = 0; i < len; i++) {
    const t = i / sampleRate;
    out[i] = out[i] * 0.34 + (rand() * 2 - 1) * 0.4 * Math.exp(-t / 0.0007);
  }
  return out;
}

/** Stable per-key value in 0..1. Every key on a real board sounds a little different, but always the same. */
export function keyVoice(code: string): number {
  let h = 2166136261;
  for (let i = 0; i < code.length; i++) {
    h ^= code.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 15;
  h = Math.imul(h, 2246822507);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}
