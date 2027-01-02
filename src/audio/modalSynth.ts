import { getSwitchById } from '../data/catalog';
import { KeyboardConfig } from '../types/keyboard';
import { getSwitchVoice, SwitchVoice } from './switchVoice';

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
  /** Struck directly by the stem or finger, so a soft plate underneath doesn't dull it. Contact time in ms. */
  directMs?: number;
}

interface PlateAcoustics {
  hz: number;
  t60: number;
  gain: number;
}

const PLATE: Record<KeyboardConfig['plate'], PlateAcoustics> = {
  aluminum: { hz: 1120, t60: 0.072, gain: 0.52 },
  brass: { hz: 1560, t60: 0.13, gain: 0.66 },
  'carbon-fiber': { hz: 1360, t60: 0.048, gain: 0.6 },
  fr4: { hz: 800, t60: 0.046, gain: 0.54 },
  polycarbonate: { hz: 540, t60: 0.056, gain: 0.6 },
  pom: { hz: 400, t60: 0.05, gain: 0.66 },
};

const CASE: Record<KeyboardConfig['case']['material'], PlateAcoustics> = {
  aluminum: { hz: 318, t60: 0.13, gain: 0.46 },
  polycarbonate: { hz: 232, t60: 0.082, gain: 0.62 },
  acrylic: { hz: 292, t60: 0.115, gain: 0.58 },
  wood: { hz: 250, t60: 0.07, gain: 0.7 },
  abs: { hz: 405, t60: 0.075, gain: 0.58 },
};

/** How much of the PE pad's pop gets through. A soft plate lands too gently to excite the film fully. */
const PE_POP: Record<KeyboardConfig['plate'], number> = { aluminum: 1, brass: 1, 'carbon-fiber': 1, fr4: 0.95, polycarbonate: 0.8, pom: 0.7 };

/** Frequency ratios for a stiff rectangular panel. Inharmonic, which is what stops it sounding like a tone. */
const PANEL_RATIOS = [1, 1.47, 2.09, 2.56, 3.14];
/** Ratios of a free bar, used for metallic case ping. */
const BAR_RATIOS = [1, 2.756, 5.404];

const CAP_HEIGHT: Record<KeyboardConfig['keycaps']['profile'], number> = {
  cherry: 1,
  oem: 1.14,
  osa: 1.1,
  asa: 1.4,
  mda: 0.98,
  sal: 1.26,
  mao: 1.2,
  sa: 1.48,
  mt3: 1.36,
  kat: 1.3,
  dsa: 0.84,
  xda: 0.96,
  'low-profile': 0.62,
  moa: 0.9,
  ldsa: 0.57,
  mbk: 0.52,
};

/** Ring of a 1u cap, how long it lasts, how loud it is, and how much weight it puts into the landing. */
const CAP_MATERIAL: Record<KeyboardConfig['keycaps']['material'], PlateAcoustics & { mass: number; contact: number }> = {
  pbt: { hz: 2120, t60: 0.019, gain: 0.44, mass: 1, contact: 1.1 },
  abs: { hz: 2700, t60: 0.03, gain: 0.48, mass: 0.88, contact: 0.96 },
  pc: { hz: 3250, t60: 0.036, gain: 0.5, mass: 0.94, contact: 0.84 },
  ceramic: { hz: 4300, t60: 0.085, gain: 0.5, mass: 1.5, contact: 0.66 },
  pudding: { hz: 2480, t60: 0.026, gain: 0.47, mass: 0.95, contact: 0.98 },
  pom: { hz: 1750, t60: 0.014, gain: 0.4, mass: 1.1, contact: 1.3 },
  wood: { hz: 1380, t60: 0.024, gain: 0.54, mass: 1.2, contact: 1.18 },
  metal: { hz: 3500, t60: 0.14, gain: 0.46, mass: 2.4, contact: 0.52 },
  jelly: { hz: 1950, t60: 0.017, gain: 0.43, mass: 1, contact: 1.24 },
  frosted: { hz: 2950, t60: 0.028, gain: 0.48, mass: 0.94, contact: 0.9 },
  marble: { hz: 2500, t60: 0.048, gain: 0.56, mass: 2, contact: 0.68 },
};

/** Thick-walled shapes ring lower than their height suggests; thin or wide ones higher. */
const CAP_WALL: Partial<Record<KeyboardConfig['keycaps']['profile'], number>> = {
  osa: 0.86,
  asa: 0.84,
  mda: 1.18,
  moa: 0.8,
  ldsa: 1.2,
  sal: 1.08,
  mao: 0.72,
};

/** Where a build's parts colour the recorded keystroke, so the recording follows the parts as well. */
export interface ToneBand {
  hz: number;
  q: number;
  db: number;
}

export function getToneBands(config: KeyboardConfig, { overOwnRecording = false } = {}): ToneBand[] {
  const voice = getSwitchVoice(getSwitchById(config.switch.id));
  const plate = PLATE[config.plate];
  const cap = CAP_MATERIAL[config.keycaps.material];
  const height = CAP_HEIGHT[config.keycaps.profile];
  // Soft plates and tall caps swallow the switch's own brightness.
  const crisp = (config.plate === 'pom' ? 0.45 : config.plate === 'polycarbonate' ? 0.8 : 1) / Math.max(1, height);
  const foam = config.mods.caseFoam;
  const pop = config.mods.peSwitchPad ? PE_POP[config.plate] : 0;
  return [
    // Case foam. An empty case booms; each filling takes away a different part of the sound.
    { hz: 290, q: 1.1, db: { none: 4, eva: -3, poron: -1, silicone: -5 }[foam] },
    { hz: 1100, q: 0.9, db: { none: 0, eva: 2.5, poron: -2.5, silicone: -4 }[foam] },
    { hz: 4200, q: 0.7, db: { none: 1.5, eva: 0.5, poron: -3.5, silicone: -6 }[foam] },
    // PE pad: a lift where the pop sits, with a little of the weight below it taken out.
    { hz: 1750, q: 1.4, db: 9 * pop },
    { hz: 520, q: 1.1, db: -4 * pop },
    // Plate foam takes the hollow ring from between the plate and the circuit board.
    { hz: 2600, q: 1, db: config.mods.plateFoam ? -4 : 0 },
    // The switch's own ring. A recording of this very switch already has it.
    ...(overOwnRecording
      ? []
      : [
          { hz: voice.cushionHz || voice.bottomHz, q: 1.5, db: voice.cushionHz ? 7 : 7 * crisp },
          { hz: voice.topHz * 1.9, q: 1.2, db: voice.cushionHz ? -6 : 5 * crisp },
        ]),
    { hz: plate.hz * (plate.hz < 600 ? 1 : 1.3), q: 1.3, db: config.mods.plateFoam ? 0 : 5 },
    { hz: (cap.hz * 1.4) / Math.pow(height, 0.8), q: 1.3, db: { pbt: -2.5, abs: 3, pc: 4.5, ceramic: 6, pudding: 0.5, pom: -4.5, wood: -3.5, metal: 7, jelly: -1.5, frosted: 3, marble: 2 }[config.keycaps.material] },
    // The hollow under the cap: taller caps hold more air and speak lower.
    { hz: 620 / height, q: 1.2, db: 5 * (height - 0.72) },
  ];
}

/**
 * Foam soaks up the ring that follows each hit. This is how far the recording's tail is pulled down
 * after the impact, as a share of its level: 1 leaves it alone.
 */
export function recordedTail(config: KeyboardConfig): number {
  return { none: 1, eva: 0.5, poron: 0.4, silicone: 0.2 }[config.mods.caseFoam] * (config.mods.plateFoam ? 0.7 : 1);
}

export function getBoardModes(config: KeyboardConfig, size: KeySize, kind: StrikeKind): Mode[] {
  const { mods, keycaps } = config;
  const modes: Mode[] = [];
  const foam = mods.caseFoam;
  const isUp = kind === 'up';

  const height = CAP_HEIGHT[keycaps.profile];

  // Keycap: a small shell over a pocket of air. Taller and wider shells ring lower; harder ones ring longer.
  const cap = CAP_MATERIAL[keycaps.material];
  const sizeDrop = size === 'space' ? 0.42 : size === 'large' ? 0.72 : 1;
  const wall = CAP_WALL[keycaps.profile] ?? 1;
  const capHz = (cap.hz * sizeDrop * wall) / Math.pow(height, 0.9);
  const capT60 = cap.t60 * (size === 'space' ? 1.7 : 1);
  // PBT caps on a soft plate mostly absorb the hit; hard caps ring whatever is under them.
  const softCap = config.plate === 'pom' && (keycaps.material === 'pbt' || keycaps.material === 'pom') ? 0.5 : 1;
  const capMs = 0.2 * cap.contact * Math.sqrt(height);
  [1, 1.62, 2.38].forEach((r, i) =>
    modes.push({ directMs: capMs, hz: capHz * r * (isUp ? 1.12 : 1), t60: capT60 / Math.sqrt(r), gain: (cap.gain * softCap * (isUp ? 1.35 : 1)) / (i + 1) / Math.pow(height, 1.1) })
  );
  modes.push({ hz: (600 * Math.sqrt(sizeDrop) * wall) / Math.pow(height, 1.1), t60: 0.02 + height * 0.012, gain: (isUp ? 0.14 : 0.3) * height * height * Math.sqrt(cap.mass) });

  // Switch: the stem landing in its housing on the way down, and stopping against the top on the way back.
  const voice = getSwitchVoice(getSwitchById(config.switch.id));
  const wet = config.switch.lubed ? 0.8 : 1;
  const wobble = config.switch.filmed ? 0.94 : 1;
  const housingHz = (isUp ? voice.topHz * 1.06 : voice.bottomHz) * wobble;
  const softPlate = config.plate === 'pom' ? 0.5 : config.plate === 'polycarbonate' ? 0.85 : 1;
  const housingGain = ((voice.gain * wet * softPlate) / Math.max(1, height)) * (isUp ? 0.62 * voice.returnGain : 1);
  [1, 1.58, 2.44].forEach((r, i) => modes.push({ directMs: voice.directMs * (config.switch.lubed ? 1.2 : 1), hz: housingHz * r, t60: voice.t60 / Math.pow(r, 0.6), gain: housingGain / Math.pow(i + 1, 1.1) }));
  if (voice.poleGain && !isUp) modes.push({ hz: voice.poleHz, t60: 0.021, gain: voice.poleGain * wet * softPlate });
  if (voice.cushionHz) {
    const thud = voice.cushionGain * (isUp ? 0.5 * voice.returnGain : 1);
    modes.push({ hz: voice.cushionHz * (isUp ? 1.35 : 1), t60: 0.03, gain: thud }, { hz: voice.cushionHz * 2.3, t60: 0.016, gain: thud * 0.4 });
  }

  // A cushioned stem keeps most of its energy to itself, so the board under it barely speaks.
  const reach = 1 - getSwitchById(config.switch.id).dsp.dampening * 0.72;

  // Plate: takes the bottom-out directly. Foam against it shortens the ring.
  const plate = PLATE[config.plate];
  const plateDamp = (mods.plateFoam ? 0.55 : 1) * (mods.peSwitchPad ? 0.85 : 1) * (config.case.mount === 'gasket' ? 0.88 : 1);
  // Soft plates flex as a whole. Their upper modes hardly speak.
  const rolloff = config.plate === 'pom' || config.plate === 'polycarbonate' ? 1.5 : 0.8;
  PANEL_RATIOS.forEach((r, i) =>
    modes.push({
      hz: plate.hz * r * (size === 'space' ? 0.86 : 1),
      t60: (plate.t60 * plateDamp) / Math.pow(r, 0.9),
      gain: (plate.gain * reach * (isUp ? 0.55 : 1)) / Math.pow(i + 1, rolloff),
    })
  );

  // PE pad: a taut film under the switches that adds the "marble" pop around 1.3-2 kHz.
  //     A soft plate or a tall, heavy cap lands too gently to excite it, so the pop gives way to thock.
  if (mods.peSwitchPad) {
    const g = (PE_POP[config.plate] * (voice.cushionHz ? 0.3 : 1) * (isUp ? 0.4 : 1)) / height;
    modes.push({ hz: size === 'space' ? 980 : 1340, t60: 0.024, gain: 1.0 * g });
    modes.push({ hz: size === 'space' ? 1510 : 2060, t60: 0.016, gain: 0.6 * g });
  }

  // Case: the hollow body, and where thock lives. Foam and tape shorten its ring far more than they quieten
  // the first hit, which is why a stuffed board sounds deep and dry rather than thin.
  const body = CASE[config.case.material];
  const ring = { none: 1.8, eva: 0.75, poron: 0.6, silicone: 0.35 }[foam];
  const weight = { none: 1.15, eva: 0.82, poron: 0.86, silicone: 0.6 }[foam];
  const mount = { gasket: 0.84, top: 0.9, tray: 1.1 }[config.case.mount];
  const slim = config.formFactor === 'low-profile' ? 1.5 : 1;
  const tape = 1 - mods.tapeModLayers * 0.05;
  PANEL_RATIOS.slice(0, 4).forEach((r, i) =>
    modes.push({
      hz: body.hz * r * slim * tape,
      t60: (body.t60 * ring) / Math.pow(r, 0.7),
      gain: (body.gain * reach * (isUp ? 1 : voice.bodyGain) * mount * weight * (isUp ? 0.3 : 1) * (size === 'space' ? 1.45 : 1)) / (i * 0.7 + 1),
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
  const voice = getSwitchVoice(getSwitchById(config.switch.id));
  let ms = (kind === 'up' ? 0.24 : 0.31) * voice.contact;
  if (config.switch.lubed) ms *= 1.28;
  ms *= { pom: 1.55, polycarbonate: 1.34, fr4: 1.08, aluminum: 1, 'carbon-fiber': 0.92, brass: 0.8 }[config.plate];
  if (config.mods.plateFoam) ms *= 1.1;
  ms *= Math.sqrt(CAP_HEIGHT[config.keycaps.profile]);
  ms *= CAP_MATERIAL[config.keycaps.material].contact;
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
  const rough = config.switch.lubed ? 0.16 : 0.34;
  const makePulse = (ms: number) => {
    const pulseLen = Math.max(4, Math.round((ms / 1000) * sampleRate * 2));
    const shape = new Float32Array(pulseLen);
    for (let i = 0; i < pulseLen; i++) {
      const w = Math.sin((Math.PI * (i + 0.5)) / pulseLen);
      shape[i] = (w * w * (1 - rough + rough * (rand() * 2 - 1) * 1.6)) / pulseLen;
    }
    return shape;
  };
  const boardPulse = makePulse(contactMs(config, kind));

  for (const mode of modes) {
    if (mode.hz > sampleRate * 0.45) continue;
    const pulse = mode.directMs ? makePulse(mode.directMs) : boardPulse;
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
      const y = (i < pulse.length ? pulse[i] * drive : 0) + a1 * y1 + a2 * y2;
      y2 = y1;
      y1 = y;
      out[i] += y;
    }
  }

  const fade = Math.floor(len * 0.25);
  for (let i = 0; i < fade; i++) out[len - 1 - i] *= i / fade;
  return out;
}

/** The stem sliding down its rails. Lube takes most of it away. */
export function renderScratch(config: KeyboardConfig, sampleRate: number, seed: number): Float32Array<ArrayBuffer> {
  const voice = getSwitchVoice(getSwitchById(config.switch.id));
  const rand = seededRandom(seed * 313 + 17);
  const len = Math.ceil(sampleRate * 0.022);
  const out = new Float32Array(len);
  const amount = voice.scratch * (config.switch.lubed ? 0.22 : 1);
  const w = (2 * Math.PI * voice.scratchHz) / sampleRate;
  const r = Math.exp((-Math.PI * 1500) / sampleRate);
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < len; i++) {
    const y = (rand() * 2 - 1) * (1 - r) + 2 * r * Math.cos(w) * y1 - r * r * y2;
    y2 = y1;
    y1 = y;
    out[i] = y * amount * Math.sin((Math.PI * (i + 0.5)) / len) * (0.7 + 0.3 * Math.sin(i * 0.011 * (1 + seed * 0.2)));
  }
  return out;
}

/** A click bar or click jacket: a thin steel or plastic leaf snapping against the housing. */
export function renderClick(sampleRate: number, seed: number, heavy: boolean, voice: Pick<SwitchVoice, 'clickHz' | 'clickT60'>): Float32Array<ArrayBuffer> {
  const rand = seededRandom(seed * 131 + (heavy ? 5 : 3));
  const len = Math.ceil(sampleRate * 0.03);
  const out = new Float32Array(len);
  const partials = heavy
    ? [[1, 1, 1], [1.56, 0.72, 0.8], [2.36, 0.43, 0.55], [3.1, 0.29, 0.3]]
    : [[1, 0.8, 1], [1.56, 0.62, 0.7], [2.19, 0.36, 0.45]];
  for (const [ratio, ring, gain] of partials) {
    const t60 = voice.clickT60 * ring;
    const w = (2 * Math.PI * voice.clickHz * ratio * (0.985 + rand() * 0.03)) / sampleRate;
    if (w > Math.PI * 0.95) continue;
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
