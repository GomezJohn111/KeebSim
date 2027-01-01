import { DEFAULT_CONFIG } from '../data/presets';
import { KeyboardConfig } from '../types/keyboard';

function base64UrlEncode(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(b64: string): string {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function encodeBuildToHash(config: KeyboardConfig): string {
  const json = JSON.stringify(config);
  return `#build=${base64UrlEncode(json)}`;
}

export function decodeBuildFromHash(hash: string): KeyboardConfig | null {
  if (!hash || !hash.startsWith('#build=')) return null;
  try {
    const raw = hash.slice('#build='.length);
    const parsed = JSON.parse(base64UrlDecode(raw)) as Partial<KeyboardConfig>;
    if (!parsed || typeof parsed !== 'object' || !parsed.layout || !parsed.case || !parsed.switch) {
      return null;
    }
    return {
      ...DEFAULT_CONFIG,
      ...parsed,
      formFactor: parsed.formFactor ?? DEFAULT_CONFIG.formFactor,
      case: { ...DEFAULT_CONFIG.case, ...parsed.case },
      mods: { ...DEFAULT_CONFIG.mods, ...parsed.mods },
      switch: { ...DEFAULT_CONFIG.switch, ...parsed.switch },
      keycaps: {
        ...DEFAULT_CONFIG.keycaps,
        ...parsed.keycaps,
        osLegends: parsed.keycaps?.osLegends ?? DEFAULT_CONFIG.keycaps.osLegends,
        colors: { ...DEFAULT_CONFIG.keycaps.colors, ...parsed.keycaps?.colors },
        perKeyColors: parsed.keycaps?.perKeyColors ?? {},
      },
      rgb: { ...DEFAULT_CONFIG.rgb, ...parsed.rgb },
      deskmat: { ...DEFAULT_CONFIG.deskmat, ...parsed.deskmat },
    };
  } catch {
    return null;
  }
}

export function getConfigDiffSummary(a: KeyboardConfig, b: KeyboardConfig): string[] {
  const diffs: string[] = [];
  if (a.formFactor !== b.formFactor) diffs.push(`Profile: ${a.formFactor} → ${b.formFactor}`);
  if (a.layout !== b.layout) diffs.push(`Layout: ${a.layout}% → ${b.layout}%`);
  if (a.case.material !== b.case.material) diffs.push(`Case: ${a.case.material} → ${b.case.material}`);
  if (a.case.mount !== b.case.mount) diffs.push(`Mount: ${a.case.mount} → ${b.case.mount}`);
  if (a.plate !== b.plate) diffs.push(`Plate: ${a.plate} → ${b.plate}`);
  if (a.mods.caseFoam !== b.mods.caseFoam) diffs.push(`Case Foam: ${a.mods.caseFoam} → ${b.mods.caseFoam}`);
  if (a.mods.plateFoam !== b.mods.plateFoam) diffs.push(`Plate Foam: ${a.mods.plateFoam ? 'On' : 'Off'} → ${b.mods.plateFoam ? 'On' : 'Off'}`);
  if (a.mods.peSwitchPad !== b.mods.peSwitchPad) diffs.push(`PE Pad: ${a.mods.peSwitchPad ? 'On' : 'Off'} → ${b.mods.peSwitchPad ? 'On' : 'Off'}`);
  if (a.mods.tapeModLayers !== b.mods.tapeModLayers) diffs.push(`Tape Mod: ${a.mods.tapeModLayers}L → ${b.mods.tapeModLayers}L`);
  if (a.mods.forceBreak !== b.mods.forceBreak) diffs.push(`Force Break: ${a.mods.forceBreak ? 'On' : 'Off'} → ${b.mods.forceBreak ? 'On' : 'Off'}`);
  if (a.switch.id !== b.switch.id) diffs.push(`Switch: ${a.switch.id} → ${b.switch.id}`);
  if (a.switch.lubed !== b.switch.lubed) diffs.push(`Lube: ${a.switch.lubed ? 'Yes' : 'No'} → ${b.switch.lubed ? 'Yes' : 'No'}`);
  if (a.switch.filmed !== b.switch.filmed) diffs.push(`Film: ${a.switch.filmed ? 'Yes' : 'No'} → ${b.switch.filmed ? 'Yes' : 'No'}`);
  if (a.stabilizers !== b.stabilizers) diffs.push(`Stabs: ${a.stabilizers} → ${b.stabilizers}`);
  if (a.keycaps.profile !== b.keycaps.profile) diffs.push(`Profile: ${a.keycaps.profile.toUpperCase()} → ${b.keycaps.profile.toUpperCase()}`);
  if (a.keycaps.material !== b.keycaps.material) diffs.push(`Keycaps: ${a.keycaps.material.toUpperCase()} → ${b.keycaps.material.toUpperCase()}`);
  if (a.deskmat.material !== b.deskmat.material) diffs.push(`Surface: ${a.deskmat.material} → ${b.deskmat.material}`);
  return diffs;
}

export function formatSpecSheetText(
  config: KeyboardConfig,
  descriptor: string,
  weightG?: number
): string {
  const modsList = [
    config.mods.caseFoam !== 'none' ? `${config.mods.caseFoam.toUpperCase()} case foam` : null,
    config.mods.plateFoam ? 'Plate foam' : null,
    config.mods.peSwitchPad ? 'PE switch pad' : null,
    config.mods.tapeModLayers > 0 ? `Tempest tape (${config.mods.tapeModLayers}L)` : null,
    config.mods.forceBreak ? 'Force break' : null,
  ].filter(Boolean);

  return [
    `KeebSim Build — ${config.name}`,
    `Acoustic Profile: ${descriptor}${weightG ? ` (~${(weightG / 1000).toFixed(2)} kg)` : ''}`,
    `──────────────────────────────`,
    `Chassis:     ${config.formFactor === 'low-profile' ? 'Low-Profile Slim' : 'Standard MX'}`,
    `Layout:      ${config.layout.toUpperCase()}${config.layout === '75' && config.hasKnob ? ' (Rotary Knob)' : ''}`,
    `Case:        ${config.case.material} · ${config.case.finish} (${config.case.color})`,
    `Mount:       ${config.case.mount}`,
    `Plate:       ${config.plate}`,
    `Switches:    ${config.switch.id}${config.switch.lubed ? ' · Lubed' : ''}${config.switch.filmed ? ' · Filmed' : ''}`,
    `Stabilizers: ${config.stabilizers}`,
    `Mods:        ${modsList.length ? modsList.join(', ') : 'None (stock)'}`,
    `Keycaps:     ${config.keycaps.profile.toUpperCase()} ${config.keycaps.material.toUpperCase()} (${config.keycaps.osLegends.toUpperCase()} · ${config.keycaps.colorwayId})`,
    `Artisan:     ${config.keycaps.artisan}`,
    `Surface:     ${config.deskmat.material === 'none' ? 'Floating Studio' : config.deskmat.material}`,
  ].join('\n');
}
