import * as THREE from 'three';
import { KeyboardConfig, KeyDef } from '../types/keyboard';

/** The color of one cap: painted by hand, then the row fade, then its zone. */
export function keyColor(key: KeyDef, keycaps: KeyboardConfig['keycaps']): string {
  const custom = keycaps.perKeyColors[key.code];
  if (custom) return custom;
  const { gradient } = keycaps.colors;
  if (gradient) return `#${new THREE.Color(gradient[0]).lerp(new THREE.Color(gradient[1]), Math.min(1, key.row / 4)).getHexString()}`;
  if (key.zone === 'space') return keycaps.colors.space;
  if (key.zone === 'accent') return keycaps.colors.accent;
  if (key.zone === 'modifier') return keycaps.colors.modifier;
  return keycaps.colors.alpha;
}
