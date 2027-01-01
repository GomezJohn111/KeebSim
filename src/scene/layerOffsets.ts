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
 * Computes smooth target Y offsets.
 * The keyboard stays 100% cleanly assembled across ALL tabs by default so keycaps
 * never float unexpectedly. Use Exploded View (E) to separate all 9 layers, or
 * Hide Keycaps (K) to inspect switches and stabilizers cleanly.
 */
export function computeLayerOffsets(
  exploded: boolean,
  uiMode: 'build' | 'soundtest',
  _activeTab?: CustomizerTab
): LayerOffsets {
  if (exploded && uiMode === 'build') {
    return {
      caseBottom: 0,
      caseFoam: 0.72,
      tapeMod: 1.24,
      midBase: 1.72,
      pePad: 2.22,
      plateFoam: 2.66,
      plate: 3.16,
      switches: 3.74,
      caseTop: 4.5,
      keycaps: 5.2,
    };
  }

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
