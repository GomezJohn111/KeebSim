import { KeyDef, KeyZone, LayoutGeometry, LayoutId, LayoutSection } from '../types/keyboard';

type RawKey = [
  code: string,
  label: string,
  width?: number,
  options?: {
    subLabel?: string;
    height?: number;
    zone?: KeyZone;
    stab?: boolean;
    stabOrientation?: 'horizontal' | 'vertical';
    gap?: number;
  },
];

function buildRow(rowKeys: RawKey[], startX: number, y: number, row: number): KeyDef[] {
  const out: KeyDef[] = [];
  let x = startX;
  for (const [code, label, width = 1, opts = {}] of rowKeys) {
    if (opts.gap) x += opts.gap;
    const height = opts.height ?? 1;
    const zone: KeyZone =
      opts.zone ?? (code === 'Space' ? 'space' : 'alpha');
    out.push({
      code,
      label,
      subLabel: opts.subLabel,
      x,
      y,
      width,
      height,
      row,
      zone,
      hasStabilizer: opts.stab ?? (width >= 2 || height >= 2),
      stabOrientation: opts.stabOrientation ?? (height >= 2 ? 'vertical' : 'horizontal'),
    });
    x += width;
  }
  return out;
}

const NUM_ROW_STD: RawKey[] = [
  ['Backquote', '`', 1, { subLabel: '~', zone: 'alpha' }],
  ['Digit1', '1', 1, { subLabel: '!' }],
  ['Digit2', '2', 1, { subLabel: '@' }],
  ['Digit3', '3', 1, { subLabel: '#' }],
  ['Digit4', '4', 1, { subLabel: '$' }],
  ['Digit5', '5', 1, { subLabel: '%' }],
  ['Digit6', '6', 1, { subLabel: '^' }],
  ['Digit7', '7', 1, { subLabel: '&' }],
  ['Digit8', '8', 1, { subLabel: '*' }],
  ['Digit9', '9', 1, { subLabel: '(' }],
  ['Digit0', '0', 1, { subLabel: ')' }],
  ['Minus', '-', 1, { subLabel: '_' }],
  ['Equal', '=', 1, { subLabel: '+' }],
  ['Backspace', 'BKSP', 2, { zone: 'modifier', stab: true }],
];

const QWERTY_ROW: RawKey[] = [
  ['Tab', 'TAB', 1.5, { zone: 'modifier' }],
  ['KeyQ', 'Q'],
  ['KeyW', 'W'],
  ['KeyE', 'E'],
  ['KeyR', 'R'],
  ['KeyT', 'T'],
  ['KeyY', 'Y'],
  ['KeyU', 'U'],
  ['KeyI', 'I'],
  ['KeyO', 'O'],
  ['KeyP', 'P'],
  ['BracketLeft', '[', 1, { subLabel: '{' }],
  ['BracketRight', ']', 1, { subLabel: '}' }],
  ['Backslash', '\\', 1.5, { subLabel: '|', zone: 'modifier' }],
];

const HOME_ROW: RawKey[] = [
  ['CapsLock', 'CAPS', 1.75, { zone: 'modifier' }],
  ['KeyA', 'A'],
  ['KeyS', 'S'],
  ['KeyD', 'D'],
  ['KeyF', 'F'],
  ['KeyG', 'G'],
  ['KeyH', 'H'],
  ['KeyJ', 'J'],
  ['KeyK', 'K'],
  ['KeyL', 'L'],
  ['Semicolon', ';', 1, { subLabel: ':' }],
  ['Quote', "'", 1, { subLabel: '"' }],
  ['Enter', 'ENTER', 2.25, { zone: 'accent', stab: true }],
];

const SHIFT_ROW_STD: RawKey[] = [
  ['ShiftLeft', 'SHIFT', 2.25, { zone: 'modifier', stab: true }],
  ['KeyZ', 'Z'],
  ['KeyX', 'X'],
  ['KeyC', 'C'],
  ['KeyV', 'V'],
  ['KeyB', 'B'],
  ['KeyN', 'N'],
  ['KeyM', 'M'],
  ['Comma', ',', 1, { subLabel: '<' }],
  ['Period', '.', 1, { subLabel: '>' }],
  ['Slash', '/', 1, { subLabel: '?' }],
  ['ShiftRight', 'SHIFT', 2.75, { zone: 'modifier', stab: true }],
];

const BOTTOM_ROW_STD: RawKey[] = [
  ['ControlLeft', 'CTRL', 1.25, { zone: 'modifier' }],
  ['MetaLeft', 'WIN', 1.25, { zone: 'modifier' }],
  ['AltLeft', 'ALT', 1.25, { zone: 'modifier' }],
  ['Space', '', 6.25, { zone: 'space', stab: true }],
  ['AltRight', 'ALT', 1.25, { zone: 'modifier' }],
  ['MetaRight', 'FN', 1.25, { zone: 'modifier' }],
  ['ContextMenu', 'MENU', 1.25, { zone: 'modifier' }],
  ['ControlRight', 'CTRL', 1.25, { zone: 'modifier' }],
];

const SHIFT_ROW_COMPACT: RawKey[] = [
  ['ShiftLeft', 'SHIFT', 2.25, { zone: 'modifier', stab: true }],
  ['KeyZ', 'Z'],
  ['KeyX', 'X'],
  ['KeyC', 'C'],
  ['KeyV', 'V'],
  ['KeyB', 'B'],
  ['KeyN', 'N'],
  ['KeyM', 'M'],
  ['Comma', ',', 1, { subLabel: '<' }],
  ['Period', '.', 1, { subLabel: '>' }],
  ['Slash', '/', 1, { subLabel: '?' }],
  ['ShiftRight', 'SHIFT', 1.75, { zone: 'modifier', stab: false }],
  ['ArrowUp', '▲', 1, { zone: 'accent' }],
];

const BOTTOM_ROW_COMPACT: RawKey[] = [
  ['ControlLeft', 'CTRL', 1.25, { zone: 'modifier' }],
  ['MetaLeft', 'WIN', 1.25, { zone: 'modifier' }],
  ['AltLeft', 'ALT', 1.25, { zone: 'modifier' }],
  ['Space', '', 6.25, { zone: 'space', stab: true }],
  ['AltRight', 'ALT', 1, { zone: 'modifier' }],
  ['MetaRight', 'FN', 1, { zone: 'modifier' }],
  ['ControlRight', 'CTRL', 1, { zone: 'modifier' }],
  ['ArrowLeft', '◀', 1, { zone: 'accent' }],
  ['ArrowDown', '▼', 1, { zone: 'accent' }],
  ['ArrowRight', '▶', 1, { zone: 'accent' }],
];

const F_ROW_EXPLODED: RawKey[] = [
  ['Escape', 'ESC', 1, { zone: 'accent' }],
  ['F1', 'F1', 1, { gap: 1, zone: 'alpha' }],
  ['F2', 'F2', 1],
  ['F3', 'F3', 1],
  ['F4', 'F4', 1],
  ['F5', 'F5', 1, { gap: 0.5, zone: 'modifier' }],
  ['F6', 'F6', 1, { zone: 'modifier' }],
  ['F7', 'F7', 1, { zone: 'modifier' }],
  ['F8', 'F8', 1, { zone: 'modifier' }],
  ['F9', 'F9', 1, { gap: 0.5, zone: 'alpha' }],
  ['F10', 'F10', 1],
  ['F11', 'F11', 1],
  ['F12', 'F12', 1],
];

function centerKeys(
  keys: KeyDef[],
  id: LayoutId,
  category: LayoutGeometry['category'] = 'Standard',
  knobRaw?: { x: number; y: number }
): LayoutGeometry {
  let maxX = 0;
  let maxY = 0;
  for (const k of keys) {
    maxX = Math.max(maxX, k.x + k.width);
    maxY = Math.max(maxY, k.y + k.height);
    k.section = 0;
  }
  const cx = maxX / 2;
  const cy = maxY / 2;
  const localKnob = knobRaw ? { x: knobRaw.x - cx, y: knobRaw.y - cy } : undefined;
  return {
    id,
    category,
    isSplit: false,
    keys,
    totalWidth: maxX,
    totalDepth: maxY,
    sections: [
      {
        id: 'main',
        offsetX: 0,
        offsetZ: 0,
        yaw: 0,
        width: maxX,
        depth: maxY,
        knobPos: localKnob,
      },
    ],
    knobPos: localKnob,
  };
}

/**
 * Computes world XZ center and Y rotation of a key belonging to a layout section.
 * Matches Three.js right-handed +Y rotation convention.
 */
export function getKeyWorldTransform(
  key: KeyDef,
  sections: LayoutGeometry['sections']
): { x: number; z: number; rotY: number } {
  const sec = sections[key.section ?? 0] ?? sections[0];
  const lx = key.x + key.width / 2 - sec.width / 2;
  const lz = key.y + key.height / 2 - sec.depth / 2;
  return {
    ...sectionToWorld(sec, { x: lx, y: lz }),
    rotY: sec.yaw + (key.rotY ?? 0),
  };
}

/** Moves a point from a section's own coordinates into the scene. */
export function sectionToWorld(sec: LayoutSection, p: { x: number; y: number }): { x: number; z: number } {
  const cos = Math.cos(sec.yaw);
  const sin = Math.sin(sec.yaw);
  return { x: sec.offsetX + p.x * cos + p.y * sin, z: sec.offsetZ - p.x * sin + p.y * cos };
}

function centerOutline(pts: Array<[number, number]>, width: number, depth: number): Array<[number, number]> {
  return pts.map(([x, y]) => [x - width / 2, y - depth / 2]);
}

function tagSection(keys: KeyDef[], section: number): KeyDef[] {
  for (const k of keys) k.section = section;
  return keys;
}

export function getLayoutGeometry(layoutId: LayoutId, hasKnob = true): LayoutGeometry {
  switch (layoutId) {
    case '40': {
      const keys = [
        ...buildRow(
          [
            ['Escape', 'ESC', 1, { zone: 'accent' }],
            ['KeyQ', 'Q'],
            ['KeyW', 'W'],
            ['KeyE', 'E'],
            ['KeyR', 'R'],
            ['KeyT', 'T'],
            ['KeyY', 'Y'],
            ['KeyU', 'U'],
            ['KeyI', 'I'],
            ['KeyO', 'O'],
            ['KeyP', 'P'],
            ['Backspace', 'BKSP', 1.75, { zone: 'modifier', stab: false }],
          ],
          0,
          0,
          0
        ),
        ...buildRow(
          [
            ['Tab', 'TAB', 1.25, { zone: 'modifier' }],
            ['KeyA', 'A'],
            ['KeyS', 'S'],
            ['KeyD', 'D'],
            ['KeyF', 'F'],
            ['KeyG', 'G'],
            ['KeyH', 'H'],
            ['KeyJ', 'J'],
            ['KeyK', 'K'],
            ['KeyL', 'L'],
            ['Semicolon', ';', 1, { subLabel: ':' }],
            ['Enter', 'ENTER', 1.5, { zone: 'accent', stab: false }],
          ],
          0,
          1,
          1
        ),
        ...buildRow(
          [
            ['ShiftLeft', 'SHIFT', 1.75, { zone: 'modifier', stab: false }],
            ['KeyZ', 'Z'],
            ['KeyX', 'X'],
            ['KeyC', 'C'],
            ['KeyV', 'V'],
            ['KeyB', 'B'],
            ['KeyN', 'N'],
            ['KeyM', 'M'],
            ['Comma', ',', 1, { subLabel: '<' }],
            ['Period', '.', 1, { subLabel: '>' }],
            ['ShiftRight', 'SHIFT', 1, { zone: 'modifier' }],
            ['ArrowUp', '▲', 1, { zone: 'accent' }],
          ],
          0,
          2,
          2
        ),
        ...buildRow(
          [
            ['ControlLeft', 'CTRL', 1.25, { zone: 'modifier' }],
            ['MetaLeft', 'WIN', 1, { zone: 'modifier' }],
            ['AltLeft', 'ALT', 1.25, { zone: 'modifier' }],
            ['SpaceLeft', '', 2.25, { zone: 'space', stab: true }],
            ['Space', '', 2.75, { zone: 'space', stab: true }],
            ['MetaRight', 'FN', 1.25, { zone: 'modifier' }],
            ['ArrowLeft', '◀', 1, { zone: 'accent' }],
            ['ArrowDown', '▼', 1, { zone: 'accent' }],
            ['ArrowRight', '▶', 1, { zone: 'accent' }],
          ],
          0,
          3,
          3
        ),
      ];
      return centerKeys(keys, '40', 'Compact');
    }

    case '60': {
      const keys = [
        ...buildRow(
          [
            ['Escape', 'ESC', 1, { zone: 'accent' }],
            ...NUM_ROW_STD.slice(1),
          ],
          0,
          0,
          0
        ),
        ...buildRow(QWERTY_ROW, 0, 1, 1),
        ...buildRow(HOME_ROW, 0, 2, 2),
        ...buildRow(SHIFT_ROW_STD, 0, 3, 3),
        ...buildRow(BOTTOM_ROW_STD, 0, 4, 4),
      ];
      return centerKeys(keys, '60');
    }

    case '65': {
      const keys = [
        ...buildRow(
          [
            ['Escape', 'ESC', 1, { zone: 'accent' }],
            ...NUM_ROW_STD.slice(1),
            ['Home', 'HOME', 1, { zone: 'modifier' }],
          ],
          0,
          0,
          0
        ),
        ...buildRow([...QWERTY_ROW, ['PageUp', 'PGUP', 1, { zone: 'modifier' }]], 0, 1, 1),
        ...buildRow([...HOME_ROW, ['PageDown', 'PGDN', 1, { zone: 'modifier' }]], 0, 2, 2),
        ...buildRow([...SHIFT_ROW_COMPACT, ['End', 'END', 1, { zone: 'modifier' }]], 0, 3, 3),
        ...buildRow(BOTTOM_ROW_COMPACT, 0, 4, 4),
      ];
      return centerKeys(keys, '65');
    }

    case '75': {
      const fRow: RawKey[] = [
        ['Escape', 'ESC', 1, { zone: 'accent' }],
        ['F1', 'F1', 1],
        ['F2', 'F2', 1],
        ['F3', 'F3', 1],
        ['F4', 'F4', 1],
        ['F5', 'F5', 1, { zone: 'modifier' }],
        ['F6', 'F6', 1, { zone: 'modifier' }],
        ['F7', 'F7', 1, { zone: 'modifier' }],
        ['F8', 'F8', 1, { zone: 'modifier' }],
        ['F9', 'F9', 1],
        ['F10', 'F10', 1],
        ['F11', 'F11', 1],
        ['F12', 'F12', 1],
        ['PrintScreen', 'PRTSC', 1, { zone: 'modifier' }],
        ['Pause', 'PAUSE', 1, { zone: 'modifier' }],
      ];
      if (!hasKnob) {
        fRow.push(['Insert', 'INS', 1, { zone: 'modifier' }]);
      }
      const keys = [
        ...buildRow(fRow, 0, 0, 0),
        ...buildRow([...NUM_ROW_STD, ['Delete', 'DEL', 1, { zone: 'modifier' }]], 0, 1.15, 0),
        ...buildRow([...QWERTY_ROW, ['PageUp', 'PGUP', 1, { zone: 'modifier' }]], 0, 2.15, 1),
        ...buildRow([...HOME_ROW, ['PageDown', 'PGDN', 1, { zone: 'modifier' }]], 0, 3.15, 2),
        ...buildRow([...SHIFT_ROW_COMPACT, ['End', 'END', 1, { zone: 'modifier' }]], 0, 4.15, 3),
        ...buildRow(BOTTOM_ROW_COMPACT, 0, 5.15, 4),
      ];
      return centerKeys(keys, '75', 'Standard', hasKnob ? { x: 15.5, y: 0.5 } : undefined);
    }

    case 'tkl': {
      const navX = 15.35;
      const keys = [
        ...buildRow(
          [
            ...F_ROW_EXPLODED,
            ['PrintScreen', 'PRT', 1, { gap: 0.35, zone: 'modifier' }],
            ['ScrollLock', 'SCR', 1, { zone: 'modifier' }],
            ['Pause', 'PAU', 1, { zone: 'modifier' }],
          ],
          0,
          0,
          0
        ),
        ...buildRow(NUM_ROW_STD, 0, 1.35, 0),
        ...buildRow(
          [
            ['Insert', 'INS', 1, { zone: 'modifier' }],
            ['Home', 'HOME', 1, { zone: 'modifier' }],
            ['PageUp', 'PGUP', 1, { zone: 'modifier' }],
          ],
          navX,
          1.35,
          0
        ),
        ...buildRow(QWERTY_ROW, 0, 2.35, 1),
        ...buildRow(
          [
            ['Delete', 'DEL', 1, { zone: 'modifier' }],
            ['End', 'END', 1, { zone: 'modifier' }],
            ['PageDown', 'PGDN', 1, { zone: 'modifier' }],
          ],
          navX,
          2.35,
          1
        ),
        ...buildRow(HOME_ROW, 0, 3.35, 2),
        ...buildRow(SHIFT_ROW_STD, 0, 4.35, 3),
        ...buildRow([['ArrowUp', '▲', 1, { zone: 'accent' }]], navX + 1, 4.35, 3),
        ...buildRow(BOTTOM_ROW_STD, 0, 5.35, 4),
        ...buildRow(
          [
            ['ArrowLeft', '◀', 1, { zone: 'accent' }],
            ['ArrowDown', '▼', 1, { zone: 'accent' }],
            ['ArrowRight', '▶', 1, { zone: 'accent' }],
          ],
          navX,
          5.35,
          4
        ),
      ];
      return centerKeys(keys, 'tkl');
    }

    case '96': {
      const fRow: RawKey[] = [
        ['Escape', 'ESC', 1, { zone: 'accent' }],
        ['F1', 'F1', 1],
        ['F2', 'F2', 1],
        ['F3', 'F3', 1],
        ['F4', 'F4', 1],
        ['F5', 'F5', 1, { zone: 'modifier' }],
        ['F6', 'F6', 1, { zone: 'modifier' }],
        ['F7', 'F7', 1, { zone: 'modifier' }],
        ['F8', 'F8', 1, { zone: 'modifier' }],
        ['F9', 'F9', 1],
        ['F10', 'F10', 1],
        ['F11', 'F11', 1],
        ['F12', 'F12', 1],
        ['PrintScreen', 'PRT', 1, { zone: 'modifier' }],
        ['Delete', 'DEL', 1, { zone: 'modifier' }],
        ['Home', 'HOME', 1, { zone: 'modifier' }],
        ['End', 'END', 1, { zone: 'modifier' }],
        ['PageUp', 'PGUP', 1, { zone: 'modifier' }],
        ['PageDown', 'PGDN', 1, { zone: 'modifier' }],
      ];
      const keys = [
        ...buildRow(fRow, 0, 0, 0),
        ...buildRow(
          [
            ...NUM_ROW_STD,
            ['NumLock', 'NUM', 1, { zone: 'modifier' }],
            ['NumpadDivide', '/', 1, { zone: 'modifier' }],
            ['NumpadMultiply', '*', 1, { zone: 'modifier' }],
            ['NumpadSubtract', '-', 1, { zone: 'modifier' }],
          ],
          0,
          1.12,
          0
        ),
        ...buildRow(
          [
            ...QWERTY_ROW,
            ['Numpad7', '7', 1],
            ['Numpad8', '8', 1],
            ['Numpad9', '9', 1],
            ['NumpadAdd', '+', 1, { height: 2, zone: 'modifier', stab: true, stabOrientation: 'vertical' }],
          ],
          0,
          2.12,
          1
        ),
        ...buildRow(
          [
            ...HOME_ROW,
            ['Numpad4', '4', 1],
            ['Numpad5', '5', 1],
            ['Numpad6', '6', 1],
          ],
          0,
          3.12,
          2
        ),
        ...buildRow(
          [
            ...SHIFT_ROW_COMPACT,
            ['Numpad1', '1', 1],
            ['Numpad2', '2', 1],
            ['Numpad3', '3', 1],
            ['NumpadEnter', 'ENT', 1, { height: 2, zone: 'accent', stab: true, stabOrientation: 'vertical' }],
          ],
          0,
          4.12,
          3
        ),
        ...buildRow(
          [
            ...BOTTOM_ROW_COMPACT,
            ['Numpad0', '0', 1],
            ['NumpadDecimal', '.', 1],
          ],
          0,
          5.12,
          4
        ),
      ];
      return centerKeys(keys, '96');
    }

    case '100': {
      const navX = 15.35;
      const numX = 18.7;
      const keys = [
        ...buildRow(
          [
            ...F_ROW_EXPLODED,
            ['PrintScreen', 'PRT', 1, { gap: 0.35, zone: 'modifier' }],
            ['ScrollLock', 'SCR', 1, { zone: 'modifier' }],
            ['Pause', 'PAU', 1, { zone: 'modifier' }],
          ],
          0,
          0,
          0
        ),
        ...buildRow(NUM_ROW_STD, 0, 1.35, 0),
        ...buildRow(
          [
            ['Insert', 'INS', 1, { zone: 'modifier' }],
            ['Home', 'HOME', 1, { zone: 'modifier' }],
            ['PageUp', 'PGUP', 1, { zone: 'modifier' }],
          ],
          navX,
          1.35,
          0
        ),
        ...buildRow(
          [
            ['NumLock', 'NUM', 1, { zone: 'modifier' }],
            ['NumpadDivide', '/', 1, { zone: 'modifier' }],
            ['NumpadMultiply', '*', 1, { zone: 'modifier' }],
            ['NumpadSubtract', '-', 1, { zone: 'modifier' }],
          ],
          numX,
          1.35,
          0
        ),
        ...buildRow(QWERTY_ROW, 0, 2.35, 1),
        ...buildRow(
          [
            ['Delete', 'DEL', 1, { zone: 'modifier' }],
            ['End', 'END', 1, { zone: 'modifier' }],
            ['PageDown', 'PGDN', 1, { zone: 'modifier' }],
          ],
          navX,
          2.35,
          1
        ),
        ...buildRow(
          [
            ['Numpad7', '7', 1],
            ['Numpad8', '8', 1],
            ['Numpad9', '9', 1],
            ['NumpadAdd', '+', 1, { height: 2, zone: 'modifier', stab: true, stabOrientation: 'vertical' }],
          ],
          numX,
          2.35,
          1
        ),
        ...buildRow(HOME_ROW, 0, 3.35, 2),
        ...buildRow(
          [
            ['Numpad4', '4', 1],
            ['Numpad5', '5', 1],
            ['Numpad6', '6', 1],
          ],
          numX,
          3.35,
          2
        ),
        ...buildRow(SHIFT_ROW_STD, 0, 4.35, 3),
        ...buildRow([['ArrowUp', '▲', 1, { zone: 'accent' }]], navX + 1, 4.35, 3),
        ...buildRow(
          [
            ['Numpad1', '1', 1],
            ['Numpad2', '2', 1],
            ['Numpad3', '3', 1],
            ['NumpadEnter', 'ENT', 1, { height: 2, zone: 'accent', stab: true, stabOrientation: 'vertical' }],
          ],
          numX,
          4.35,
          3
        ),
        ...buildRow(BOTTOM_ROW_STD, 0, 5.35, 4),
        ...buildRow(
          [
            ['ArrowLeft', '◀', 1, { zone: 'accent' }],
            ['ArrowDown', '▼', 1, { zone: 'accent' }],
            ['ArrowRight', '▶', 1, { zone: 'accent' }],
          ],
          navX,
          5.35,
          4
        ),
        ...buildRow(
          [
            ['Numpad0', '0', 2, { stab: true }],
            ['NumpadDecimal', '.', 1],
          ],
          numX,
          5.35,
          4
        ),
      ];
      return centerKeys(keys, '100');
    }

    case 'ortho': {
      const keys = [
        ...buildRow(
          [
            ['Escape', 'ESC', 1, { zone: 'accent' }],
            ['Digit1', '1', 1, { subLabel: '!' }],
            ['Digit2', '2', 1, { subLabel: '@' }],
            ['Digit3', '3', 1, { subLabel: '#' }],
            ['Digit4', '4', 1, { subLabel: '$' }],
            ['Digit5', '5', 1, { subLabel: '%' }],
            ['Digit6', '6', 1, { subLabel: '^' }],
            ['Digit7', '7', 1, { subLabel: '&' }],
            ['Digit8', '8', 1, { subLabel: '*' }],
            ['Digit9', '9', 1, { subLabel: '(' }],
            ['Digit0', '0', 1, { subLabel: ')' }],
            ['Backspace', 'BKSP', 1, { zone: 'modifier' }],
          ],
          0,
          0,
          0
        ),
        ...buildRow(
          [
            ['Tab', 'TAB', 1, { zone: 'modifier' }],
            ['KeyQ', 'Q'],
            ['KeyW', 'W'],
            ['KeyE', 'E'],
            ['KeyR', 'R'],
            ['KeyT', 'T'],
            ['KeyY', 'Y'],
            ['KeyU', 'U'],
            ['KeyI', 'I'],
            ['KeyO', 'O'],
            ['KeyP', 'P'],
            ['Delete', 'DEL', 1, { zone: 'modifier' }],
          ],
          0,
          1,
          1
        ),
        ...buildRow(
          [
            ['CapsLock', 'CAPS', 1, { zone: 'modifier' }],
            ['KeyA', 'A'],
            ['KeyS', 'S'],
            ['KeyD', 'D'],
            ['KeyF', 'F'],
            ['KeyG', 'G'],
            ['KeyH', 'H'],
            ['KeyJ', 'J'],
            ['KeyK', 'K'],
            ['KeyL', 'L'],
            ['Semicolon', ';', 1, { subLabel: ':' }],
            ['Enter', 'ENT', 1, { zone: 'accent' }],
          ],
          0,
          2,
          2
        ),
        ...buildRow(
          [
            ['ShiftLeft', 'SHFT', 1, { zone: 'modifier' }],
            ['KeyZ', 'Z'],
            ['KeyX', 'X'],
            ['KeyC', 'C'],
            ['KeyV', 'V'],
            ['KeyB', 'B'],
            ['KeyN', 'N'],
            ['KeyM', 'M'],
            ['Comma', ',', 1, { subLabel: '<' }],
            ['Period', '.', 1, { subLabel: '>' }],
            ['Slash', '/', 1, { subLabel: '?' }],
            ['ShiftRight', 'SHFT', 1, { zone: 'modifier' }],
          ],
          0,
          3,
          3
        ),
        ...buildRow(
          [
            ['ControlLeft', 'CTRL', 1, { zone: 'modifier' }],
            ['MetaLeft', 'WIN', 1, { zone: 'modifier' }],
            ['AltLeft', 'ALT', 1, { zone: 'modifier' }],
            ['AltRight', 'FN', 1, { zone: 'modifier' }],
            ['MetaRight', 'LWR', 1, { zone: 'modifier' }],
            ['Space', '', 2, { zone: 'space', stab: true }],
            ['ContextMenu', 'RSE', 1, { zone: 'modifier' }],
            ['ArrowLeft', '◀', 1, { zone: 'accent' }],
            ['ArrowDown', '▼', 1, { zone: 'accent' }],
            ['ArrowUp', '▲', 1, { zone: 'accent' }],
            ['ArrowRight', '▶', 1, { zone: 'accent' }],
          ],
          0,
          4,
          4
        ),
      ];
      return centerKeys(keys, 'ortho', 'Compact');
    }

    case 'macropad': {
      const keys = [
        ...buildRow(
          [
            ['NumLock', 'NUM', 1, { zone: 'modifier' }],
            ['NumpadDivide', '/', 1, { zone: 'modifier' }],
            ['NumpadMultiply', '*', 1, { zone: 'modifier' }],
          ],
          0,
          0,
          0
        ),
        ...buildRow(
          [
            ['Numpad7', '7'],
            ['Numpad8', '8'],
            ['Numpad9', '9'],
            ['NumpadSubtract', '-', 1, { zone: 'modifier' }],
          ],
          0,
          1,
          1
        ),
        ...buildRow(
          [
            ['Numpad4', '4'],
            ['Numpad5', '5'],
            ['Numpad6', '6'],
            ['NumpadAdd', '+', 1, { height: 2, zone: 'modifier', stab: true, stabOrientation: 'vertical' }],
          ],
          0,
          2,
          2
        ),
        ...buildRow(
          [
            ['Numpad1', '1'],
            ['Numpad2', '2'],
            ['Numpad3', '3'],
          ],
          0,
          3,
          3
        ),
        ...buildRow(
          [
            ['Numpad0', '0', 2, { stab: true }],
            ['NumpadDecimal', '.'],
            ['NumpadEnter', 'ENT', 1, { zone: 'accent' }],
          ],
          0,
          4,
          4
        ),
      ];
      // Explicitly preserve full 4.0 x 5.0 footprint (knob occupies row 0, col 3)
      const cx = 2.0;
      const cy = 2.5;
      const knobPos = { x: 3.5 - cx, y: 0.5 - cy };
      for (const k of keys) k.section = 0;
      return {
        id: 'macropad',
        category: 'Compact',
        isSplit: false,
        keys,
        totalWidth: 4.0,
        totalDepth: 5.0,
        sections: [{ id: 'main', offsetX: 0, offsetZ: 0, yaw: 0, width: 4.0, depth: 5.0, knobPos }],
        knobPos,
      };
    }

    case 'alice': {
      const leftKeys = tagSection(
        [
          ...buildRow(
            [
              ['Escape', 'ESC', 1, { zone: 'accent' }],
              ['Digit1', '1', 1, { subLabel: '!' }],
              ['Digit2', '2', 1, { subLabel: '@' }],
              ['Digit3', '3', 1, { subLabel: '#' }],
              ['Digit4', '4', 1, { subLabel: '$' }],
              ['Digit5', '5', 1, { subLabel: '%' }],
              ['Digit6', '6', 1, { subLabel: '^' }],
            ],
            0,
            0,
            0
          ),
          ...buildRow(
            [
              ['Tab', 'TAB', 1.5, { zone: 'modifier' }],
              ['KeyQ', 'Q'],
              ['KeyW', 'W'],
              ['KeyE', 'E'],
              ['KeyR', 'R'],
              ['KeyT', 'T'],
            ],
            0,
            1,
            1
          ),
          ...buildRow(
            [
              ['CapsLock', 'CAPS', 1.75, { zone: 'modifier' }],
              ['KeyA', 'A'],
              ['KeyS', 'S'],
              ['KeyD', 'D'],
              ['KeyF', 'F'],
              ['KeyG', 'G'],
            ],
            0,
            2,
            2
          ),
          ...buildRow(
            [
              ['ShiftLeft', 'SHIFT', 2.25, { zone: 'modifier', stab: true }],
              ['KeyZ', 'Z'],
              ['KeyX', 'X'],
              ['KeyC', 'C'],
              ['KeyV', 'V'],
              ['KeyB', 'B'],
            ],
            0,
            3,
            3
          ),
          ...buildRow(
            [
              ['ControlLeft', 'CTRL', 1.25, { zone: 'modifier' }],
              ['MetaLeft', 'WIN', 1.25, { zone: 'modifier' }],
              ['AltLeft', 'ALT', 1.25, { zone: 'modifier' }],
              ['SpaceLeft', '', 2.25, { zone: 'space', stab: true }],
              ['MetaRight', 'FN', 1, { zone: 'modifier' }],
            ],
            0,
            4,
            4
          ),
        ],
        0
      );

      const rightKeys = tagSection(
        [
          ...buildRow(
            [
              ['Digit7', '7', 1, { subLabel: '&' }],
              ['Digit8', '8', 1, { subLabel: '*' }],
              ['Digit9', '9', 1, { subLabel: '(' }],
              ['Digit0', '0', 1, { subLabel: ')' }],
              ['Minus', '-', 1, { subLabel: '_' }],
              ['Equal', '=', 1, { subLabel: '+' }],
              ['Backspace', 'BKSP', 2, { zone: 'modifier', stab: true }],
            ],
            0.5,
            0,
            0
          ),
          ...buildRow(
            [
              ['KeyY', 'Y'],
              ['KeyU', 'U'],
              ['KeyI', 'I'],
              ['KeyO', 'O'],
              ['KeyP', 'P'],
              ['BracketLeft', '[', 1, { subLabel: '{' }],
              ['BracketRight', ']', 1, { subLabel: '}' }],
              ['Backslash', '\\', 1.5, { subLabel: '|', zone: 'modifier' }],
            ],
            0,
            1,
            1
          ),
          ...buildRow(
            [
              ['KeyH', 'H'],
              ['KeyJ', 'J'],
              ['KeyK', 'K'],
              ['KeyL', 'L'],
              ['Semicolon', ';', 1, { subLabel: ':' }],
              ['Quote', "'", 1, { subLabel: '"' }],
              ['Enter', 'ENTER', 2.25, { zone: 'accent', stab: true }],
            ],
            0.25,
            2,
            2
          ),
          ...buildRow(
            [
              ['KeyN', 'N'],
              ['KeyM', 'M'],
              ['Comma', ',', 1, { subLabel: '<' }],
              ['Period', '.', 1, { subLabel: '>' }],
              ['Slash', '/', 1, { subLabel: '?' }],
              ['ShiftRight', 'SHIFT', 1.75, { zone: 'modifier', stab: false }],
              ['ArrowUp', '▲', 1, { zone: 'accent' }],
            ],
            0.75,
            3,
            3
          ),
          ...buildRow(
            [
              ['Space', '', 2.75, { zone: 'space', stab: true }],
              ['AltRight', 'ALT', 1.25, { zone: 'modifier' }],
              ['ControlRight', 'CTRL', 1.25, { zone: 'modifier' }],
              ['ArrowLeft', '◀', 1, { zone: 'accent' }],
              ['ArrowDown', '▼', 1, { zone: 'accent' }],
              ['ArrowRight', '▶', 1, { zone: 'accent' }],
            ],
            0.25,
            4,
            4
          ),
        ],
        1
      );

      return {
        id: 'alice',
        category: 'Ergonomic',
        isSplit: false,
        isAlice: true,
        keys: [...leftKeys, ...rightKeys],
        totalWidth: 17.0,
        totalDepth: 6.4,
        // Both blocks tip so their rows run down toward the middle, in line with the forearms.
        sections: [
          { id: 'left', offsetX: -4.46, offsetZ: 0, yaw: -0.175, width: 7.25, depth: 5.0 },
          { id: 'right', offsetX: 3.84, offsetZ: 0, yaw: 0.175, width: 8.5, depth: 5.0 },
        ],
      };
    }

    case 'split-65': {
      const leftKeys = tagSection(
        [
          ...buildRow(
            [
              ['Escape', 'ESC', 1, { zone: 'accent' }],
              ['Digit1', '1', 1, { subLabel: '!' }],
              ['Digit2', '2', 1, { subLabel: '@' }],
              ['Digit3', '3', 1, { subLabel: '#' }],
              ['Digit4', '4', 1, { subLabel: '$' }],
              ['Digit5', '5', 1, { subLabel: '%' }],
              ['Digit6', '6', 1, { subLabel: '^' }],
            ],
            0,
            0,
            0
          ),
          ...buildRow(
            [
              ['Tab', 'TAB', 1.5, { zone: 'modifier' }],
              ['KeyQ', 'Q'],
              ['KeyW', 'W'],
              ['KeyE', 'E'],
              ['KeyR', 'R'],
              ['KeyT', 'T'],
            ],
            0,
            1,
            1
          ),
          ...buildRow(
            [
              ['CapsLock', 'CAPS', 1.75, { zone: 'modifier' }],
              ['KeyA', 'A'],
              ['KeyS', 'S'],
              ['KeyD', 'D'],
              ['KeyF', 'F'],
              ['KeyG', 'G'],
            ],
            0,
            2,
            2
          ),
          ...buildRow(
            [
              ['ShiftLeft', 'SHIFT', 2.25, { zone: 'modifier', stab: true }],
              ['KeyZ', 'Z'],
              ['KeyX', 'X'],
              ['KeyC', 'C'],
              ['KeyV', 'V'],
              ['KeyB', 'B'],
            ],
            0,
            3,
            3
          ),
          ...buildRow(
            [
              ['ControlLeft', 'CTRL', 1.25, { zone: 'modifier' }],
              ['MetaLeft', 'WIN', 1.25, { zone: 'modifier' }],
              ['AltLeft', 'ALT', 1.25, { zone: 'modifier' }],
              ['SpaceLeft', '', 2.25, { zone: 'space', stab: true }],
              ['MetaRight', 'FN', 1.25, { zone: 'modifier' }],
            ],
            0,
            4,
            4
          ),
        ],
        0
      );

      const rightKeys = tagSection(
        [
          ...buildRow(
            [
              ['Digit7', '7', 1, { subLabel: '&' }],
              ['Digit8', '8', 1, { subLabel: '*' }],
              ['Digit9', '9', 1, { subLabel: '(' }],
              ['Digit0', '0', 1, { subLabel: ')' }],
              ['Minus', '-', 1, { subLabel: '_' }],
              ['Equal', '=', 1, { subLabel: '+' }],
              ['Backspace', 'BKSP', 2, { zone: 'modifier', stab: true }],
              ['Home', 'HOME', 1, { zone: 'modifier' }],
            ],
            0.5,
            0,
            0
          ),
          ...buildRow(
            [
              ['KeyY', 'Y'],
              ['KeyU', 'U'],
              ['KeyI', 'I'],
              ['KeyO', 'O'],
              ['KeyP', 'P'],
              ['BracketLeft', '[', 1, { subLabel: '{' }],
              ['BracketRight', ']', 1, { subLabel: '}' }],
              ['Backslash', '\\', 1.5, { subLabel: '|', zone: 'modifier' }],
              ['PageUp', 'PGUP', 1, { zone: 'modifier' }],
            ],
            0,
            1,
            1
          ),
          ...buildRow(
            [
              ['KeyH', 'H'],
              ['KeyJ', 'J'],
              ['KeyK', 'K'],
              ['KeyL', 'L'],
              ['Semicolon', ';', 1, { subLabel: ':' }],
              ['Quote', "'", 1, { subLabel: '"' }],
              ['Enter', 'ENTER', 2.25, { zone: 'accent', stab: true }],
              ['PageDown', 'PGDN', 1, { zone: 'modifier' }],
            ],
            0.25,
            2,
            2
          ),
          ...buildRow(
            [
              ['KeyN', 'N'],
              ['KeyM', 'M'],
              ['Comma', ',', 1, { subLabel: '<' }],
              ['Period', '.', 1, { subLabel: '>' }],
              ['Slash', '/', 1, { subLabel: '?' }],
              ['ShiftRight', 'SHIFT', 1.75, { zone: 'modifier', stab: false }],
              ['ArrowUp', '▲', 1, { zone: 'accent' }],
              ['End', 'END', 1, { zone: 'modifier' }],
            ],
            0.75,
            3,
            3
          ),
          ...buildRow(
            [
              ['Space', '', 2.75, { zone: 'space', stab: true }],
              ['AltRight', 'ALT', 1.25, { zone: 'modifier' }],
              ['ContextMenu', 'FN', 1.25, { zone: 'modifier' }],
              ['ControlRight', 'CTRL', 1.25, { zone: 'modifier' }],
              ['ArrowLeft', '◀', 1, { zone: 'accent' }],
              ['ArrowDown', '▼', 1, { zone: 'accent' }],
              ['ArrowRight', '▶', 1, { zone: 'accent' }],
            ],
            0,
            4,
            4
          ),
        ],
        1
      );

      return {
        id: 'split-65',
        category: 'Split',
        isSplit: true,
        keys: [...leftKeys, ...rightKeys],
        totalWidth: 20.0,
        totalDepth: 6.2,
        // The cut follows the row stagger, so the halves fit together when pushed into one board.
        sections: [
          {
            id: 'left',
            offsetX: -5.9,
            offsetZ: 0,
            yaw: -0.1,
            width: 7.25,
            depth: 5.0,
            outline: centerOutline([[0, 0], [7, 0], [7, 1], [6.75, 1.25], [6.75, 2.5], [7.25, 3], [7.25, 5], [0, 5]], 7.25, 5),
            jackY: 3.9,
          },
          {
            id: 'right',
            offsetX: 4.8,
            offsetZ: 0,
            yaw: 0.1,
            width: 9.5,
            depth: 5.0,
            outline: centerOutline([[0.5, 0], [9.5, 0], [9.5, 5], [0, 5], [0, 4], [0.25, 3.75], [0.25, 2.25], [0, 2], [0, 1], [0.5, 0.5]], 9.5, 5),
            jackY: 4.3,
          },
        ],
      };
    }

    case 'split-ergo': {
      // Column stagger, thumb fan, screen and encoder positions follow the Sofle, measured from its published layout.
      const HALF_W = 7.37;
      const HALF_D = 6.04;
      const leftStagger = [0.375, 0.375, 0.125, 0, 0.125, 0.25];
      const rightStagger = [...leftStagger].reverse();
      const leftOutline: Array<[number, number]> = [
        [0, 0.34], [2, 0.1], [3, 0], [4, 0], [5, 0.1], [HALF_W, 0.1], [HALF_W, 4.74], [6.62, HALF_D], [4.8, 5.34], [2.74, 5.4], [1.74, 5.4], [0, 4.4],
      ];
      // Left half, inner key last: centre, then clockwise tilt in degrees and height.
      const thumbs: Array<[number, number, number, number]> = [
        [2.24, 4.9, 0, 1],
        [3.26, 4.66, 0, 1],
        [4.27, 4.66, 0, 1],
        [5.42, 4.94, 15, 1],
        [6.56, 5.14, 30, 1.5],
      ];
      const thumbKeys = (caps: Array<[string, string, KeyZone]>, section: number): KeyDef[] =>
        caps.map(([code, label, zone], i) => {
          const [cx, cy, tilt, height] = thumbs[i];
          const side = section === 0 ? 1 : -1;
          const x = section === 0 ? cx : HALF_W - cx;
          return { code, label, x: x - 0.5, y: cy - height / 2, width: 1, height, row: 4, zone, section, rotY: (-side * tilt * Math.PI) / 180 };
        });

      const leftGrid: Array<Array<[string, string, KeyZone?, string?]>> = [
        [
          ['Escape', 'ESC', 'accent'],
          ['Digit1', '1', 'alpha', '!'],
          ['Digit2', '2', 'alpha', '@'],
          ['Digit3', '3', 'alpha', '#'],
          ['Digit4', '4', 'alpha', '$'],
          ['Digit5', '5', 'alpha', '%'],
        ],
        [
          ['Tab', 'TAB', 'modifier'],
          ['KeyQ', 'Q'],
          ['KeyW', 'W'],
          ['KeyE', 'E'],
          ['KeyR', 'R'],
          ['KeyT', 'T'],
        ],
        [
          ['CapsLock', 'CAPS', 'modifier'],
          ['KeyA', 'A'],
          ['KeyS', 'S'],
          ['KeyD', 'D'],
          ['KeyF', 'F'],
          ['KeyG', 'G'],
        ],
        [
          ['ShiftLeft', 'SHFT', 'modifier'],
          ['KeyZ', 'Z'],
          ['KeyX', 'X'],
          ['KeyC', 'C'],
          ['KeyV', 'V'],
          ['KeyB', 'B'],
        ],
      ];

      const rightGrid: Array<Array<[string, string, KeyZone?, string?]>> = [
        [
          ['Digit6', '6', 'alpha', '^'],
          ['Digit7', '7', 'alpha', '&'],
          ['Digit8', '8', 'alpha', '*'],
          ['Digit9', '9', 'alpha', '('],
          ['Digit0', '0', 'alpha', ')'],
          ['Backspace', 'BKSP', 'modifier'],
        ],
        [
          ['KeyY', 'Y'],
          ['KeyU', 'U'],
          ['KeyI', 'I'],
          ['KeyO', 'O'],
          ['KeyP', 'P'],
          ['Backslash', '\\', 'modifier', '|'],
        ],
        [
          ['KeyH', 'H'],
          ['KeyJ', 'J'],
          ['KeyK', 'K'],
          ['KeyL', 'L'],
          ['Semicolon', ';', 'alpha', ':'],
          ['Quote', "'", 'alpha', '"'],
        ],
        [
          ['KeyN', 'N'],
          ['KeyM', 'M'],
          ['Comma', ',', 'alpha', '<'],
          ['Period', '.', 'alpha', '>'],
          ['Slash', '/', 'alpha', '?'],
          ['ShiftRight', 'SHFT', 'modifier'],
        ],
      ];

      const leftKeys: KeyDef[] = [];
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 6; c++) {
          const [code, label, zone = 'alpha', subLabel] = leftGrid[r][c];
          leftKeys.push({
            code,
            label,
            subLabel,
            x: c,
            y: r + leftStagger[c],
            width: 1,
            height: 1,
            row: r,
            zone,
            section: 0,
          });
        }
      }
      leftKeys.push(
        ...thumbKeys(
          [
            ['ControlLeft', 'CTRL', 'modifier'],
            ['AltLeft', 'ALT', 'modifier'],
            ['MetaLeft', 'CMD', 'modifier'],
            ['MetaRight', 'LWR', 'modifier'],
            ['SpaceLeft', '', 'space'],
          ],
          0
        )
      );

      const rightKeys: KeyDef[] = [];
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 6; c++) {
          const [code, label, zone = 'alpha', subLabel] = rightGrid[r][c];
          rightKeys.push({
            code,
            label,
            subLabel,
            x: c + HALF_W - 6,
            y: r + rightStagger[c],
            width: 1,
            height: 1,
            row: r,
            zone,
            section: 1,
          });
        }
      }
      rightKeys.push(
        ...thumbKeys(
          [
            ['ControlRight', 'CTRL', 'modifier'],
            ['AltRight', 'ALT', 'modifier'],
            ['ContextMenu', 'RSE', 'modifier'],
            ['Enter', 'ENT', 'accent'],
            ['Space', '', 'space'],
          ],
          1
        )
      );

      return {
        id: 'split-ergo',
        category: 'Split',
        isSplit: true,
        keys: [...leftKeys, ...rightKeys],
        totalWidth: 19.4,
        totalDepth: 7.6,
        sections: ([0, 1] as const).map((i) => {
          const side = i === 0 ? 1 : -1;
          const place = (x: number, y: number) => ({ x: side * (x - HALF_W / 2), y: y - HALF_D / 2 });
          const left = centerOutline(leftOutline, HALF_W, HALF_D);
          return {
            id: i === 0 ? 'left' : 'right',
            offsetX: -side * 5.7,
            offsetZ: 0,
            yaw: -side * 0.17,
            width: HALF_W,
            depth: HALF_D,
            outline: i === 0 ? left : left.map(([x, y]): [number, number] => [-x, y]).reverse(),
            knobPos: place(6.62, 3.5),
            screen: place(6.66, 1.25),
            jackY: 2.55,
          };
        }),
      };
    }
  }
}

export const LAYOUT_OPTIONS: Array<{
  id: LayoutId;
  category: LayoutGeometry['category'];
  name: string;
  keyCount: string;
  description: string;
}> = [
  { id: '60', category: 'Standard', name: '60%', keyCount: '61 keys', description: 'Minimal desk footprint, pure typing' },
  { id: '65', category: 'Standard', name: '65%', keyCount: '68 keys', description: 'Arrows + nav column, compact width' },
  { id: '75', category: 'Standard', name: '75%', keyCount: '84 keys', description: 'F-row, arrows & optional rotary knob' },
  { id: 'tkl', category: 'Standard', name: 'Tenkeyless', keyCount: '87 keys', description: 'Classic tenkeyless tournament layout' },
  { id: '96', category: 'Standard', name: '96%', keyCount: '100 keys', description: 'Full numpad in a tight compact frame' },
  { id: '100', category: 'Standard', name: 'Full size', keyCount: '104 keys', description: 'Traditional ANSI board with numpad' },
  { id: '40', category: 'Compact', name: '40%', keyCount: '45 keys', description: 'Split spacebars, layered minimal travel board' },
  { id: 'ortho', category: 'Compact', name: 'Ortholinear', keyCount: '59 keys', description: 'Straight column grid (Preonic / Planck style)' },
  { id: 'macropad', category: 'Compact', name: 'Number pad', keyCount: '17 keys, knob', description: 'Dedicated numpad with fluted rotary encoder' },
  { id: 'alice', category: 'Ergonomic', name: 'Alice', keyCount: '65 keys', description: 'One case with both hands angled inward' },
  { id: 'split-65', category: 'Split', name: 'Split 65%', keyCount: '70 keys', description: 'A regular 65% cut along its rows and joined by a cable' },
  { id: 'split-ergo', category: 'Split', name: 'Split columnar', keyCount: '58 keys, 2 knobs', description: 'Staggered columns with fanned thumb keys, like the Sofle' },
];
