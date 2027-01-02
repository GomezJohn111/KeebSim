import { getSwitchById } from '../data/catalog';
import { AcousticProfile, KeyboardConfig, SwitchSpec } from '../types/keyboard';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

const LAYOUT_WEIGHT_MULT: Record<KeyboardConfig['layout'], number> = {
  '40': 0.72,
  '60': 0.86,
  '65': 0.92,
  '75': 1.0,
  tkl: 1.12,
  '96': 1.18,
  '100': 1.28,
  ortho: 0.78,
  macropad: 0.42,
  alice: 1.06,
  'split-65': 0.96,
  'split-ergo': 0.76,
};

const CASE_BASE_WEIGHT_G: Record<KeyboardConfig['case']['material'], number> = {
  aluminum: 1620,
  wood: 980,
  polycarbonate: 910,
  acrylic: 840,
  abs: 590,
};

const PLATE_WEIGHT_G: Record<KeyboardConfig['plate'], number> = {
  brass: 390,
  aluminum: 120,
  fr4: 75,
  'carbon-fiber': 65,
  polycarbonate: 58,
  pom: 52,
};

/** Leaves the middle of a score alone and eases it toward the ends, so stacked mods still read differently. */
function score(v: number, min: number): number {
  const eased = v > 65 ? 65 + 34 * (1 - Math.exp(-(v - 65) / 62)) : v;
  return Math.round(clamp(eased, min, 99));
}

/** True when the switch plays a recording of itself, not one borrowed from a similar switch. */
export function hasOwnRecording(sw: SwitchSpec): boolean {
  return sw.baseSamplePack.startsWith('cc0-');
}

/**
 * How a build sounds. `overOwnRecording` leaves out what imitates the switch itself, for shaping a
 * recording that already is that switch.
 */
export function computeAcousticProfile(config: KeyboardConfig, { overOwnRecording = false } = {}): AcousticProfile {
  const sw = getSwitchById(config.switch.id);
  const own = overOwnRecording ? { pitch: 1, lowDb: 0, midDb: 0, highDb: 0 } : sw.dsp;

  let pitchMult = own.pitch;
  let lowDb = own.lowDb;
  let midDb = own.midDb;
  let highDb = own.highDb;
  let lowpassHz = 14500;
  let pingGain = 0.04;
  let pingFreq = 680;
  let pePopGain = 0;
  let stabRattleGain = 0;
  let clickBarGain = sw.dsp.clickBar;
  let tactileGain = sw.dsp.tactileBump;
  let cavityWet = 0.24;
  let cavityDecayMs = 95;
  let overallGain = 1.0 - sw.dsp.dampening * 0.42;

  const insights: string[] = [];

  // Case material resonance
  switch (config.case.material) {
    case 'aluminum':
      highDb += 1.4;
      pingGain += 0.16;
      pingFreq = 720;
      cavityDecayMs += 30;
      break;
    case 'polycarbonate':
      pitchMult *= 0.94;
      lowDb += 2.2;
      highDb -= 1.8;
      pingGain *= 0.25;
      cavityWet += 0.05;
      insights.push('Polycarbonate case softens harsh treble into a warmer tone');
      break;
    case 'acrylic':
      pitchMult *= 0.97;
      midDb += 1.8;
      cavityWet += 0.1;
      cavityDecayMs += 20;
      insights.push('Stacked acrylic adds hollow, poppy mid-range warmth');
      break;
    case 'wood':
      pitchMult *= 0.92;
      lowDb += 3.2;
      midDb += 1.0;
      highDb -= 2.2;
      pingGain *= 0.1;
      cavityDecayMs -= 20;
      insights.push('Walnut wood absorbs metallic ring for deep organic thock');
      break;
    case 'abs':
      pitchMult *= 1.01;
      midDb += 0.6;
      pingGain *= 0.35;
      break;
  }

  // Mounting style
  switch (config.case.mount) {
    case 'gasket':
      lowDb += 1.2;
      highDb -= 0.8;
      pingGain *= 0.45;
      cavityWet -= 0.04;
      break;
    case 'top':
      highDb += 1.0;
      pingGain *= 0.95;
      break;
    case 'tray':
      highDb += 1.6;
      pingGain *= 1.55;
      cavityDecayMs += 35;
      if (config.case.material === 'aluminum' && !config.mods.forceBreak) {
        insights.push('Unbroken aluminum tray mount creates noticeable metallic ping');
      }
      break;
  }

  // Plate material
  switch (config.plate) {
    case 'aluminum':
      highDb += 1.2;
      midDb += 0.5;
      break;
    case 'brass':
      pitchMult *= 1.06;
      highDb += 3.2;
      midDb += 1.4;
      lowDb -= 1.2;
      pingGain += 0.09;
      pingFreq = 860;
      insights.push('Brass plate delivers sharp, high-density clack feedback');
      break;
    case 'polycarbonate':
      pitchMult *= 0.93;
      lowDb += 2.4;
      highDb -= 2.0;
      lowpassHz -= 1600;
      break;
    case 'fr4':
      pitchMult *= 0.97;
      midDb += 1.8;
      lowDb += 0.8;
      break;
    case 'pom':
      pitchMult *= 0.91;
      lowDb += 3.0;
      midDb += 1.0;
      highDb -= 2.5;
      lowpassHz -= 2200;
      insights.push('POM plate rounds off bottom-out highs for creamy resonance');
      break;
    case 'carbon-fiber':
      pitchMult *= 1.05;
      highDb += 2.4;
      midDb += 1.8;
      break;
  }

  // Case foam
  switch (config.mods.caseFoam) {
    case 'none':
      cavityWet += 0.16;
      cavityDecayMs += 45;
      if (config.case.material === 'aluminum') {
        insights.push('No case foam leaves open resonance and livelier echo');
      }
      break;
    case 'poron':
      cavityWet -= 0.12;
      cavityDecayMs -= 38;
      lowDb += 1.5;
      highDb -= 1.0;
      pingGain *= 0.25;
      overallGain *= 0.92;
      break;
    case 'eva':
      cavityWet -= 0.09;
      cavityDecayMs -= 28;
      midDb += 0.8;
      pingGain *= 0.35;
      overallGain *= 0.94;
      break;
    case 'silicone':
      cavityWet -= 0.18;
      cavityDecayMs -= 52;
      lowDb += 0.6;
      highDb -= 1.8;
      pingGain *= 0.12;
      overallGain *= 0.82;
      break;
  }

  // Plate foam
  if (config.mods.plateFoam) {
    lowDb += 1.2;
    highDb -= 1.4;
    lowpassHz -= 1100;
    cavityWet -= 0.04;
    overallGain *= 0.92;
  }

  // PE Switch Pad — unmistakable marbly pop!
  if (config.mods.peSwitchPad) {
    midDb += 3.4;
    lowDb += 0.8;
    pePopGain = 0.42;
    insights.push('PE switch pad adds a crisp 1.2 kHz marbly mid-range pop');
  }

  // Tempest Tape Mod (1-3 layers)
  if (config.mods.tapeModLayers > 0) {
    const l = config.mods.tapeModLayers;
    lowDb += l * 1.15;
    midDb += l * 0.65;
    highDb -= l * 0.85;
    lowpassHz -= l * 480;
    pitchMult *= 1 - l * 0.018;
  }

  // Force Break Mod kills metal case ping
  if (config.mods.forceBreak) {
    pingGain *= 0.08;
    if (config.case.material === 'aluminum' && config.mods.caseFoam !== 'none') {
      insights.push(`${config.mods.caseFoam.toUpperCase()} foam + Force Break silence aluminum case ping`);
    }
  }

  // Switch Mods: Lubed & Filmed
  if (config.switch.lubed) {
    highDb -= 2.2;
    lowDb += 1.1;
    lowpassHz -= 1200;
    pitchMult *= 0.97;
    clickBarGain *= 0.82;
    overallGain *= 0.91;
  }
  if (config.switch.filmed) {
    lowDb += 0.9;
    midDb += 0.5;
    pingGain *= 0.72;
  }

  // Stabilizers
  switch (config.stabilizers) {
    case 'stock':
      stabRattleGain = 0.62;
      insights.push('Stock stabilizers introduce metallic wire tick on Space & Enter');
      break;
    case 'lubed':
      stabRattleGain = 0.09;
      break;
    case 'holee':
      stabRattleGain = 0.01;
      break;
  }

  // Keycap profile
  switch (config.keycaps.profile) {
    case 'cherry':
      break;
    case 'oem':
      pitchMult *= 0.98;
      midDb += 0.8;
      break;
    case 'sa':
      pitchMult *= 0.88;
      lowDb += 3.2;
      highDb -= 1.6;
      cavityWet += 0.07;
      insights.push('Tall SA spherical keycaps deepen resonance noticeably');
      break;
    case 'sal':
      pitchMult *= 0.93;
      lowDb += 1.9;
      highDb -= 0.6;
      cavityWet += 0.03;
      break;
    case 'mao':
      pitchMult *= 0.94;
      lowDb += 2.2;
      highDb -= 1.4;
      cavityWet += 0.04;
      break;
    case 'osa':
      pitchMult *= 0.97;
      midDb += 0.6;
      lowDb += 0.8;
      break;
    case 'asa':
      pitchMult *= 0.9;
      lowDb += 2.8;
      highDb -= 1.2;
      cavityWet += 0.05;
      break;
    case 'mda':
      pitchMult *= 1.01;
      midDb += 1.2;
      break;
    case 'mt3':
      pitchMult *= 0.91;
      lowDb += 2.6;
      highDb -= 0.8;
      cavityWet += 0.05;
      insights.push('Tall, deep-dished MT3 keycaps give a fuller, lower landing');
      break;
    case 'kat':
      pitchMult *= 0.93;
      lowDb += 2.0;
      highDb -= 1.4;
      cavityWet += 0.04;
      break;
    case 'moa':
      pitchMult *= 0.98;
      lowDb += 1.4;
      highDb -= 0.8;
      break;
    case 'ldsa':
      pitchMult *= 1.03;
      lowDb -= 0.8;
      break;
    case 'dsa':
      pitchMult *= 1.05;
      highDb += 0.8;
      lowDb -= 1.2;
      break;
    case 'xda':
      pitchMult *= 1.03;
      midDb += 1.0;
      lowDb -= 0.8;
      break;
    case 'low-profile':
      pitchMult *= 1.04;
      highDb += 0.9;
      lowDb -= 1.0;
      break;
    case 'mbk':
      pitchMult *= 1.07;
      highDb += 1.3;
      lowDb -= 1.6;
      break;
  }

  // Low-profile chassis acoustics
  if (config.formFactor === 'low-profile') {
    pitchMult *= 1.05;
    midDb += 1.2;
    lowDb -= 0.8;
    cavityDecayMs -= 22;
    insights.push('Slim low-profile chassis creates tight, crisp short-travel resonance');
  }

  // Keycap material
  switch (config.keycaps.material) {
    case 'pbt':
      pitchMult *= 0.95;
      lowDb += 1.4;
      highDb -= 1.2;
      break;
    case 'abs':
      pitchMult *= 1.04;
      highDb += 1.8;
      midDb += 0.6;
      break;
    case 'pc':
      pitchMult *= 1.06;
      highDb += 2.4;
      lowDb -= 0.6;
      break;
    case 'ceramic':
      pitchMult *= 1.02;
      highDb += 3.6;
      lowDb += 1.0;
      insights.push('Ceramic keycaps add a glassy ring on top of a heavier landing');
      break;
    case 'pudding':
      pitchMult *= 0.98;
      midDb += 1.0;
      break;
    case 'jelly':
      pitchMult *= 0.94;
      highDb -= 1.4;
      break;
    case 'frosted':
      pitchMult *= 1.04;
      highDb += 1.6;
      break;
    case 'marble':
      pitchMult *= 0.96;
      highDb += 2.0;
      lowDb += 2.0;
      insights.push('Stone keycaps land heavy with a sharp edge');
      break;
    case 'pom':
      pitchMult *= 0.93;
      lowDb += 1.8;
      highDb -= 2.0;
      break;
    case 'wood':
      pitchMult *= 0.9;
      lowDb += 2.4;
      highDb -= 2.4;
      insights.push('Wooden keycaps give a warm, dry knock');
      break;
    case 'metal':
      pitchMult *= 1.05;
      highDb += 3.0;
      lowDb += 1.4;
      insights.push('Metal keycaps are heavy and ring after the landing');
      break;
  }

  // Deskmat surface
  switch (config.deskmat.material) {
    case 'none':
      break;
    case 'cloth':
      lowDb += 0.6;
      highDb -= 0.4;
      break;
    case 'felt':
      lowDb += 1.2;
      highDb -= 1.4;
      cavityWet -= 0.05;
      overallGain *= 0.92;
      break;
    case 'wood-desk':
      cavityWet += 0.08;
      midDb += 1.0;
      break;
    case 'glass':
      highDb += 2.0;
      cavityWet += 0.1;
      pitchMult *= 1.03;
      break;
  }

  // Silent switches override harsh treble
  if (sw.dsp.dampening > 0.4) {
    if (!overOwnRecording) lowpassHz = Math.min(lowpassHz, 4200);
    cavityWet *= 0.45;
    pingGain *= 0.25;
    insights.unshift('Silicone stem dampeners hush bottom-out for office-quiet typing');
  } else if (sw.dsp.clickBar >= 0.5) {
    insights.unshift(`${sw.shortName} click mechanism produces crisp high-frequency snap`);
  }

  // How far the build leans from clack to thock. Damping takes the top off the recorded impact and lets
  // the body of the board carry the sound; a filter alone would only make a clack duller.
  const warmth = sw.dsp.clickBar > 0.3 ? 0 : clamp((lowDb - highDb - 6) / 30, 0, 1);
  lowpassHz *= Math.pow(0.1, warmth);

  lowpassHz = clamp(lowpassHz, 1300, 15000);
  cavityWet = clamp(cavityWet, 0.02, 0.48);
  cavityDecayMs = clamp(cavityDecayMs, 32, 180);
  pitchMult = clamp(pitchMult, 0.72, 1.32);

  // User-facing signature scores (0..100)
  const thock = score(30 + warmth * 92 + (0.95 - pitchMult) * 60, 10);
  const clack = score(74 - warmth * 74 + highDb * 1.6 + (pitchMult - 0.95) * 60, 10);
  const creamy = score(
    36 +
      (config.switch.lubed ? 22 : 0) +
      (config.mods.peSwitchPad ? 14 : 0) +
      config.mods.tapeModLayers * 6 +
      (config.mods.caseFoam !== 'none' ? 12 : -8) +
      (config.case.mount === 'gasket' ? 10 : 0) -
      stabRattleGain * 28 -
      sw.dsp.clickBar * 35,
    8
  );
  const poppy = score(
    34 +
      (config.mods.peSwitchPad ? 32 : 0) +
      midDb * 4.5 +
      (config.mods.tapeModLayers > 0 ? 10 : 0) +
      (config.plate === 'fr4' || config.plate === 'polycarbonate' ? 8 : 0),
    10
  );
  const quiet = score(
    24 +
      sw.dsp.dampening * 65 +
      (config.mods.caseFoam === 'silicone'
        ? 20
        : config.mods.caseFoam === 'poron'
          ? 14
          : config.mods.caseFoam === 'eva'
            ? 10
            : -12) +
      (config.mods.plateFoam ? 10 : 0) +
      (config.switch.lubed ? 8 : 0) -
      sw.dsp.clickBar * 40,
    5
  );

  let descriptor = 'Balanced Clack';
  if (quiet >= 78) descriptor = 'Whisper Silent';
  else if (clickBarGain >= 0.45) descriptor = 'Crisp Clicky';
  else if (warmth >= 0.82) descriptor = 'Deep Thock';
  else if (creamy >= 76 && poppy >= 70) descriptor = 'Creamy Marble';
  else if (creamy >= 74 && warmth >= 0.45) descriptor = 'Creamy Thock';
  else if (warmth >= 0.55) descriptor = 'Deep Thock';
  else if (poppy >= 75) descriptor = 'Marbly Pop';
  else if (clack >= 74) descriptor = 'Bright Clack';
  else if (thock > clack) descriptor = 'Warm Thock';

  const estimatedPeakHz = Math.round(
    clickBarGain > 0.3 ? 5200 * pitchMult : 1900 * Math.pow(0.22, warmth) * Math.sqrt(pitchMult)
  );

  const caseWeightMult = config.formFactor === 'low-profile' ? 0.62 : 1.0;
  const estimatedWeightG = Math.round(
    CASE_BASE_WEIGHT_G[config.case.material] * LAYOUT_WEIGHT_MULT[config.layout] * caseWeightMult +
      PLATE_WEIGHT_G[config.plate] +
      (config.mods.caseFoam === 'silicone' ? 240 : config.mods.caseFoam === 'eva' ? 45 : config.mods.caseFoam === 'poron' ? 35 : 0) +
      ((config.layout === '75' && config.hasKnob) || config.layout === 'macropad' ? 45 : 0)
  );

  return {
    pitchMult,
    lowGainDb: clamp(lowDb, -8, 12),
    lowFreq: 360,
    midGainDb: clamp(midDb, -6, 11),
    midFreq: config.mods.peSwitchPad ? 1240 : 980,
    midQ: config.mods.peSwitchPad ? 2.4 : 1.4,
    highGainDb: clamp(highDb, -10, 10),
    highFreq: 3400,
    lowpassHz,
    warmth,
    pingGain: clamp(pingGain, 0, 0.35),
    pingFreq,
    pePopGain,
    stabRattleGain,
    clickBarGain,
    tactileGain,
    cavityWet,
    cavityDecayMs,
    overallGain: clamp(overallGain, 0.3, 1.15),
    scores: { thock, clack, creamy, poppy, quiet },
    descriptor,
    estimatedPeakHz,
    estimatedWeightG,
    insights: insights.slice(0, 3),
  };
}
