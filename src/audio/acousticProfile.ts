import { getSwitchById } from '../data/catalog';
import { AcousticProfile, KeyboardConfig } from '../types/keyboard';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function computeAcousticProfile(config: KeyboardConfig): AcousticProfile {
  const sw = getSwitchById(config.switch.id);

  let pitchMult = sw.dsp.pitch;
  let lowDb = sw.dsp.lowDb;
  let midDb = sw.dsp.midDb;
  let highDb = sw.dsp.highDb;
  let lowpassHz = 9500;
  let pingGain = 0.04;
  let pingFreq = 680;
  let pePopGain = 0;
  let stabRattleGain = 0;
  let clickBarGain = sw.dsp.clickBar;
  let tactileGain = sw.dsp.tactileBump;
  let cavityWet = 0.24;
  let cavityDecayMs = 95;
  let overallGain = 1.0 - sw.dsp.dampening * 0.42;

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
      break;
    case 'acrylic':
      pitchMult *= 0.97;
      midDb += 1.8;
      cavityWet += 0.1;
      cavityDecayMs += 20;
      break;
    case 'wood':
      pitchMult *= 0.92;
      lowDb += 3.2;
      midDb += 1.0;
      highDb -= 2.2;
      pingGain *= 0.1;
      cavityDecayMs -= 20;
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
      break;
    case 'xda':
      pitchMult *= 1.03;
      midDb += 1.0;
      lowDb -= 0.8;
      break;
  }

  // Keycap material
  if (config.keycaps.material === 'pbt') {
    pitchMult *= 0.95;
    lowDb += 1.4;
    highDb -= 1.2;
  } else {
    pitchMult *= 1.04;
    highDb += 1.8;
    midDb += 0.6;
  }

  // Deskmat surface
  switch (config.deskmat.material) {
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
    lowpassHz = Math.min(lowpassHz, 2800);
    cavityWet *= 0.45;
    pingGain *= 0.25;
  }

  lowpassHz = clamp(lowpassHz, 1900, 12000);
  cavityWet = clamp(cavityWet, 0.02, 0.48);
  cavityDecayMs = clamp(cavityDecayMs, 32, 180);
  pitchMult = clamp(pitchMult, 0.72, 1.32);

  // User-facing signature scores (0..100)
  const thock = Math.round(
    clamp(52 + lowDb * 5.2 - (pitchMult - 0.95) * 95 - (sw.dsp.clickBar * 28), 10, 99)
  );
  const clack = Math.round(
    clamp(48 + highDb * 5.5 + (pitchMult - 0.95) * 90 + sw.dsp.clickBar * 22, 10, 99)
  );
  const creamy = Math.round(
    clamp(
      36 +
        (config.switch.lubed ? 22 : 0) +
        (config.mods.peSwitchPad ? 14 : 0) +
        (config.mods.tapeModLayers * 6) +
        (config.mods.caseFoam !== 'none' ? 12 : -8) +
        (config.case.mount === 'gasket' ? 10 : 0) -
        stabRattleGain * 28 -
        sw.dsp.clickBar * 35,
      8,
      99
    )
  );
  const poppy = Math.round(
    clamp(
      34 +
        (config.mods.peSwitchPad ? 32 : 0) +
        midDb * 4.5 +
        (config.mods.tapeModLayers > 0 ? 10 : 0) +
        (config.plate === 'fr4' || config.plate === 'polycarbonate' ? 8 : 0),
      10,
      99
    )
  );
  const quiet = Math.round(
    clamp(
      24 +
        sw.dsp.dampening * 65 +
        (config.mods.caseFoam === 'silicone' ? 20 : config.mods.caseFoam === 'poron' ? 14 : config.mods.caseFoam === 'eva' ? 10 : -12) +
        (config.mods.plateFoam ? 10 : 0) +
        (config.switch.lubed ? 8 : 0) -
        sw.dsp.clickBar * 40,
      5,
      99
    )
  );

  let descriptor = 'Balanced Clack';
  if (quiet >= 78) descriptor = 'Whisper Silent';
  else if (clickBarGain >= 0.45) descriptor = 'Crisp Clicky';
  else if (creamy >= 76 && poppy >= 70) descriptor = 'Creamy Marble';
  else if (creamy >= 74 && thock >= 72) descriptor = 'Creamy Thock';
  else if (thock >= 76) descriptor = 'Deep Thock';
  else if (poppy >= 75) descriptor = 'Marbly Pop';
  else if (clack >= 74) descriptor = 'Bright Clack';
  else if (thock > clack) descriptor = 'Warm Thock';

  const estimatedPeakHz = Math.round(clamp(460 * Math.pow(pitchMult, 2.2) + highDb * 24 - lowDb * 16, 180, 1450));

  return {
    pitchMult,
    lowGainDb: clamp(lowDb, -8, 12),
    lowFreq: 210,
    midGainDb: clamp(midDb, -6, 11),
    midFreq: config.mods.peSwitchPad ? 1240 : 980,
    midQ: config.mods.peSwitchPad ? 2.4 : 1.4,
    highGainDb: clamp(highDb, -10, 10),
    highFreq: 3400,
    lowpassHz,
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
  };
}
