import { CASE_FOAMS, PLATES } from '../data/catalog';
import { KeyboardConfig } from '../types/keyboard';
import { LayerOffsets } from './layerOffsets';

/** The parts of a taken-apart board from the top down, with where each one's name goes. */
export function layerNames(config: KeyboardConfig, offsets: LayerOffsets): Array<{ y: number; label: string }> {
  const { mods } = config;
  return [
    { y: offsets.keycaps + 0.9, label: 'Keycaps' },
    { y: offsets.caseTop + 0.6, label: 'Top case' },
    { y: offsets.switches + 0.6, label: 'Switches and stabilizers' },
    { y: offsets.plate + 0.4, label: `${PLATES.find((p) => p.id === config.plate)?.name.replace(/ \(.*\)/, '')} plate` },
    mods.plateFoam ? { y: offsets.plateFoam + 0.28, label: 'Plate foam' } : null,
    mods.peSwitchPad ? { y: offsets.pePad + 0.22, label: 'PE switch pad' } : null,
    mods.tapeModLayers > 0 ? { y: offsets.tapeMod + 0.1, label: mods.tapeModLayers === 1 ? '1 layer of tape' : `${mods.tapeModLayers} layers of tape` } : null,
    mods.caseFoam !== 'none' ? { y: offsets.caseFoam, label: `${CASE_FOAMS.find((f) => f.id === mods.caseFoam)?.shortName} case foam` } : null,
    { y: offsets.caseBottom - 0.15, label: 'Bottom case' },
  ].filter((x): x is { y: number; label: string } => Boolean(x));
}
