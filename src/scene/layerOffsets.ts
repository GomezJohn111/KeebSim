import { CustomizerTab } from '../types/keyboard';

export interface LayerOffsets {
  caseBottom: number;
  caseFoam: number;
  tapeMod: number;
  midBase: number;
  pePad: number;
  plateFoam: number;
  plate: number;
  switches: number;
  caseTop: number;
  keycaps: number;
}

/**
 * Computes smooth target Y offsets for Smart Auto-Peek and manual Exploded View.
 * Internal customization tabs gently lift covering layers so every mod happens live!
 */
export function computeLayerOffsets(
  exploded: boolean,
  uiMode: 'build' | 'soundtest',
  activeTab: CustomizerTab
): LayerOffsets {
  if (exploded) {
    return {
      caseBottom: 0,
      caseFoam: 0.72,
      tapeMod: 1.24,
      midBase: 1.72,
      pePad: 2.22,
      plateFoam: 2.66,
      plate: 3.16,
      switches: 3.74,
      caseTop: 4.55,
      keycaps: 5.45,
    };
  }

  // Always neatly assembled during Sound Test mode
  if (uiMode === 'soundtest') {
    return {
      caseBottom: 0,
      caseFoam: 0,
      tapeMod: 0,
      midBase: 0,
      pePad: 0,
      plateFoam: 0,
      plate: 0,
      switches: 0,
      caseTop: 0,
      keycaps: 0,
    };
  }

  // Smart Auto-Peek per build tab
  switch (activeTab) {
    case 'switches':
    case 'stabilizers':
      return {
        caseBottom: 0,
        caseFoam: 0,
        tapeMod: 0,
        midBase: 0,
        pePad: 0,
        plateFoam: 0,
        plate: 0,
        switches: 0.25,
        caseTop: 0.2,
        keycaps: 2.35,
      };
    case 'plate':
      return {
        caseBottom: 0,
        caseFoam: 0,
        tapeMod: 0,
        midBase: 0,
        pePad: 0,
        plateFoam: 0,
        plate: 0.65,
        switches: 1.65,
        caseTop: 2.55,
        keycaps: 3.45,
      };
    case 'mods':
      return {
        caseBottom: 0,
        caseFoam: 0.55,
        tapeMod: 1.0,
        midBase: 1.45,
        pePad: 1.9,
        plateFoam: 2.3,
        plate: 2.8,
        switches: 3.45,
        caseTop: 4.2,
        keycaps: 4.95,
      };
    default:
      return {
        caseBottom: 0,
        caseFoam: 0,
        tapeMod: 0,
        midBase: 0,
        pePad: 0,
        plateFoam: 0,
        plate: 0,
        switches: 0,
        caseTop: 0,
        keycaps: 0,
      };
  }
}
