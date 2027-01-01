import { KeyDef, KeyZone, LayoutGeometry, LayoutId } from '../types/keyboard';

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
  knobRaw?: { x: number; y: number }
): LayoutGeometry {
  let maxX = 0;
  let maxY = 0;
  for (const k of keys) {
    maxX = Math.max(maxX, k.x + k.width);
    maxY = Math.max(maxY, k.y + k.height);
  }
  const cx = maxX / 2;
  const cy = maxY / 2;
  return {
    id,
    keys,
    totalWidth: maxX,
    totalDepth: maxY,
    knobPos: knobRaw ? { x: knobRaw.x - cx, y: knobRaw.y - cy } : undefined,
  };
}

export function getLayoutGeometry(layoutId: LayoutId, hasKnob = true): LayoutGeometry {
  switch (layoutId) {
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
        fRow.push(['Delete', 'DEL', 1, { zone: 'modifier' }]);
      }
      const keys = [
        ...buildRow(fRow, 0, 0, 0),
        ...buildRow([...NUM_ROW_STD, ['Delete', 'DEL', 1, { zone: 'modifier' }]], 0, 1.15, 0),
        ...buildRow([...QWERTY_ROW, ['PageUp', 'PGUP', 1, { zone: 'modifier' }]], 0, 2.15, 1),
        ...buildRow([...HOME_ROW, ['PageDown', 'PGDN', 1, { zone: 'modifier' }]], 0, 3.15, 2),
        ...buildRow([...SHIFT_ROW_COMPACT, ['End', 'END', 1, { zone: 'modifier' }]], 0, 4.15, 3),
        ...buildRow(BOTTOM_ROW_COMPACT, 0, 5.15, 4),
      ];
      return centerKeys(keys, '75', hasKnob ? { x: 15.5, y: 0.5 } : undefined);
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
            ['Numpad0', '0', 2, { stab: true }],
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
  }
}

export const LAYOUT_OPTIONS: Array<{
  id: LayoutId;
  name: string;
  keyCount: string;
  description: string;
}> = [
  { id: '60', name: '60% Compact', keyCount: '61 keys', description: 'Minimal desk footprint, pure typing' },
  { id: '65', name: '65% Enthusiast', keyCount: '68 keys', description: 'Arrows + nav column, compact width' },
  { id: '75', name: '75% Exploded', keyCount: '83–84 keys', description: 'F-row, arrows & optional rotary knob' },
  { id: 'tkl', name: 'TKL (80%)', keyCount: '87 keys', description: 'Classic tenkeyless tournament layout' },
  { id: '96', name: '96% (1800)', keyCount: '100 keys', description: 'Full numpad in a tight compact frame' },
  { id: '100', name: 'Full-Size (100%)', keyCount: '104 keys', description: 'Traditional ANSI board with numpad' },
];
