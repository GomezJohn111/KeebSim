import * as THREE from 'three';
import { LegendStyle, OsLegendMode } from '../types/keyboard';

const textureCache = new Map<string, THREE.CanvasTexture>();

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

export function getBrushedMetalRoughnessMap(): THREE.CanvasTexture {
  const key = 'brushed_metal_rough';
  const cached = textureCache.get(key);
  if (cached) return cached;

  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#888888';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const v = 112 + Math.floor(Math.random() * 44);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  textureCache.set(key, tex);
  return tex;
}

/** Value noise on a lattice that repeats every `px` by `py` cells, so the texture tiles without a seam. */
function tileNoise(x: number, y: number, px: number, py: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const at = (i: number, j: number) => {
    const a = ((i % px) + px) % px;
    const b = ((j % py) + py) % py;
    let h = Math.imul(a, 374761393) + Math.imul(b, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * sx;
  const low = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * sx;
  return top + (low - top) * sy;
}

/** World units covered by one tile of wood. The extruded parts are UV-mapped in world units. */
const WOOD_SPAN = 14;

/**
 * Flat-sawn grain running along u: wandering growth rings, broad lighter and darker figure,
 * fine fibres and open pores. With `planks`, the tile is cut into that many boards.
 */
export function getWoodTexture(baseHex = '#6D4C37', planks = 0): THREE.CanvasTexture {
  const key = `wood_${baseHex}_${planks}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const S = 1024;
  const [c, ctx] = makeCanvas(S, S);
  const image = ctx.createImageData(S, S);
  const base = [1, 3, 5].map((i) => parseInt(baseHex.slice(i, i + 2), 16));
  // A desk is paler and quieter than a case, so it doesn't compete with the keyboard.
  const depth = planks ? 0.36 : 0.85;
  const dark = base.map((v) => v * (1 - 0.62 * depth));
  const light = base.map((v, i) => Math.min(255, v * (1 + [0.5, 0.42, 0.3][i] * depth)));

  for (let j = 0; j < S; j++) {
    const v = j / S;
    const board = planks ? Math.floor(v * planks) : 0;
    // Each board was cut from a different part of the log.
    const shift = board * 0.37;
    const boardTone = planks ? ((board * 7) % 5) / 5 - 0.4 : 0;
    const seam = planks ? Math.min((v * planks) % 1, 1 - ((v * planks) % 1)) * (S / planks) : 99;
    for (let i = 0; i < S; i++) {
      const u = (i / S + shift) % 1;
      const warp =
        (tileNoise(u * 4, v * 9, 4, 9) - 0.5) * 3.2 + (tileNoise(u * 13, v * 26, 13, 26) - 0.5) * 0.8;
      const ring = v * 46 + warp;
      const phase = ring - Math.floor(ring);
      // Soft on one side and crisp on the other, like a year's growth.
      const line = phase < 0.86 ? Math.pow(phase / 0.86, 4) : (1 - phase) / 0.14;
      const strength = tileNoise(u * 3, ring * 0.5, 3, 23);
      const figure =
        (tileNoise(u * 2, v * 11 + warp * 0.35, 2, 11) - 0.5) * 1.1 +
        (tileNoise(u * 7, v * 38 + warp * 0.8, 7, 38) - 0.5) * 0.6;
      const fibre = tileNoise(u * 90, v * 512 + warp * 11, 90, 512) - 0.5;
      // The shimmer that crosses the grain on an oiled board.
      const curl = tileNoise(u * 48 + warp, v * 5, 48, 5) - 0.5;

      let t = 0.56 + figure * 0.62 - line * strength * 0.62 + fibre * 0.22 + curl * 0.12 + boardTone * 0.3;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const from = t < 0.5 ? dark : base;
      const to = t < 0.5 ? base : light;
      const k = t < 0.5 ? t * 2 : t * 2 - 1;
      const shade = seam < 1.6 ? 0.62 : 1;
      const o = (j * S + i) * 4;
      image.data[o] = (from[0] + (to[0] - from[0]) * k) * shade;
      image.data[o + 1] = (from[1] + (to[1] - from[1]) * k) * shade;
      image.data[o + 2] = (from[2] + (to[2] - from[2]) * k) * shade;
      image.data[o + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);

  // Pores: short dark dashes that follow the grain.
  ctx.fillStyle = `rgba(20, 10, 4, ${0.34 * depth})`;
  for (let n = 0; n < 4200; n++) {
    ctx.fillRect(tileNoise(n + 0.5, 1.5, 8192, 7) * S, tileNoise(n + 0.5, 4.5, 8192, 7) * S, 2 + (n % 6), 1);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1 / WOOD_SPAN, 1 / WOOD_SPAN);
  tex.anisotropy = 8;
  textureCache.set(key, tex);
  return tex;
}

export function getCarbonFiberTexture(): THREE.CanvasTexture {
  const key = 'carbon_fiber';
  const cached = textureCache.get(key);
  if (cached) return cached;

  const [c, ctx] = makeCanvas(64, 64);
  ctx.fillStyle = '#1D1F23';
  ctx.fillRect(0, 0, 64, 64);

  const cell = 8;
  for (let y = 0; y < 64; y += cell) {
    for (let x = 0; x < 64; x += cell) {
      const diag = ((x + y) / cell) % 2 === 0;
      const grad = ctx.createLinearGradient(x, y, x + cell, y + cell);
      if (diag) {
        grad.addColorStop(0, '#353942');
        grad.addColorStop(0.5, '#262930');
        grad.addColorStop(1, '#1A1C21');
      } else {
        grad.addColorStop(0, '#1B1D22');
        grad.addColorStop(0.5, '#2D3138');
        grad.addColorStop(1, '#3D414A');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, cell, cell);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(20, 8);
  textureCache.set(key, tex);
  return tex;
}

export function getFabricTexture(baseHex: string, kind: 'cloth' | 'felt'): THREE.CanvasTexture {
  const key = `fabric_${kind}_${baseHex}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);

  if (kind === 'cloth') {
    for (let y = 0; y < 128; y += 4) {
      for (let x = 0; x < 128; x += 4) {
        ctx.fillStyle = (x + y) % 8 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.045)';
        ctx.fillRect(x, y, 2, 2);
      }
    }
  } else {
    for (let i = 0; i < 1800; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.055)' : 'rgba(0,0,0,0.065)';
      ctx.fillRect(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 3, 1);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 8);
  textureCache.set(key, tex);
  return tex;
}

export function getFoamTexture(baseHex: string): THREE.CanvasTexture {
  const key = `foam_${baseHex}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.12)';
    const x = Math.random() * 128;
    const y = Math.random() * 128;
    ctx.beginPath();
    ctx.arc(x, y, 0.7 + Math.random() * 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 3);
  textureCache.set(key, tex);
  return tex;
}

export function getPaintersTapeTexture(): THREE.CanvasTexture {
  const key = 'painters_tape';
  const cached = textureCache.get(key);
  if (cached) return cached;

  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#3B78B8';
  ctx.fillRect(0, 0, 256, 256);

  for (let s = 0; s < 4; s++) {
    const sy = s * 64;
    ctx.fillStyle = s % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(0, sy, 256, 62);
    ctx.fillStyle = 'rgba(20, 46, 78, 0.35)';
    ctx.fillRect(0, sy + 62, 256, 2);
  }
  for (let x = 0; x < 256; x += 3) {
    ctx.fillStyle = x % 6 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)';
    ctx.fillRect(x, 0, 1, 256);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  textureCache.set(key, tex);
  return tex;
}

function mapDisplayLabel(
  code: string,
  label: string,
  osLegends: OsLegendMode,
  legendStyle: LegendStyle
): string {
  if (osLegends === 'mac') {
    if (code === 'MetaLeft') return '⌘';
    if (code === 'AltLeft' || code === 'AltRight') return '⌥';
    if (code === 'ControlLeft' || code === 'ControlRight') return legendStyle === 'minimal' ? '⌃' : 'control';
  }
  if (legendStyle === 'minimal') {
    if (code === 'ShiftLeft' || code === 'ShiftRight') return '⇧';
    if (code === 'Backspace') return '⌫';
    if (code === 'Enter' || code === 'NumpadEnter') return '↵';
    if (code === 'Tab') return '⇥';
    if (code === 'CapsLock') return '⇪';
    if (code === 'ControlLeft' || code === 'ControlRight') return '⌃';
  }
  if (osLegends === 'mac') {
    if (code === 'Backspace') return 'delete';
    if (code === 'Enter') return 'return';
    if (code === 'ShiftLeft' || code === 'ShiftRight') return 'shift';
    if (code === 'Tab') return 'tab';
    if (code === 'CapsLock') return 'caps';
  }
  return label;
}

/** National Park is drawn from routed trail signs, the closest relative of the engraved lettering on classic keycaps. */
export const LEGEND_FONT = '"National Park Variable", "Helvetica Neue", Arial, sans-serif';
const SYMBOL_FONT = '-apple-system, "Segoe UI Symbol", "DejaVu Sans", sans-serif';

function drawArrow(ctx: CanvasRenderingContext2D, glyph: string, x: number, y: number, r: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate({ '▲': 0, '▶': Math.PI / 2, '▼': Math.PI, '◀': -Math.PI / 2 }[glyph] ?? 0);
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.95, r * 0.7);
  ctx.lineTo(-r * 0.95, r * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Fine surface grain for bead-blasted metal and textured PBT. */
export function getGrainTexture(kind: 'keycap' | 'metal'): THREE.CanvasTexture {
  const key = `grain_${kind}`;
  const cached = textureCache.get(key);
  if (cached) return cached;
  const [c, ctx] = makeCanvas(256, 256);
  const img = ctx.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + (Math.random() - 0.5) * 150;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.setScalar(kind === 'keycap' ? 2.2 : 1.6);
  tex.channel = kind === 'keycap' ? 1 : 0;
  tex.anisotropy = 8;
  textureCache.set(key, tex);
  return tex;
}

/** Wavy grain lines for wooden caps. Seeded by the key so no two caps repeat. */
function drawGrain(ctx: CanvasRenderingContext2D, w: number, h: number, code: string) {
  let seed = 7;
  for (let i = 0; i < code.length; i++) seed = (seed * 31 + code.charCodeAt(i)) % 9973;
  const rand = () => (seed = (seed * 137 + 187) % 9973) / 9973;
  const phase = rand() * 6;
  for (let y = 8; y < h - 8; y += 6 + rand() * 12) {
    ctx.strokeStyle = rand() > 0.3 ? `rgba(38,18,4,${0.1 + rand() * 0.22})` : 'rgba(255,226,180,0.16)';
    ctx.lineWidth = 1 + rand() * 3.5;
    ctx.beginPath();
    // Stop short of the border: the side walls stretch whatever sits there.
    for (let x = 8; x <= w - 8; x += 12) ctx.lineTo(x, y + Math.sin(x * 0.014 + phase + y * 0.021) * 7);
    ctx.stroke();
  }
}

/** Branching pale and dark veins for stone caps. Seeded by the key. */
function drawVeins(ctx: CanvasRenderingContext2D, w: number, h: number, code: string) {
  let seed = 11;
  for (let i = 0; i < code.length; i++) seed = (seed * 37 + code.charCodeAt(i)) % 9973;
  const rand = () => (seed = (seed * 137 + 187) % 9973) / 9973;
  for (let v = 0; v < 5; v++) {
    ctx.strokeStyle = v % 2 ? 'rgba(24,24,32,0.5)' : 'rgba(255,255,255,0.62)';
    ctx.lineWidth = 1.2 + rand() * (v % 2 ? 2.4 : 5);
    let x = 10 + rand() * (w - 20);
    let y = 10;
    const drift = (rand() - 0.5) * 22;
    ctx.beginPath();
    ctx.moveTo(x, y);
    while (y < h - 20) {
      x = Math.min(w - 10, Math.max(10, x + drift + (rand() - 0.5) * 30));
      y += 8 + rand() * 16;
      ctx.lineTo(x, Math.min(y, h - 10));
    }
    ctx.stroke();
  }
}

/** Legend printed on the front wall of a cap, on a clear ground. */
export function getFrontLegendTexture(
  code: string,
  label: string,
  subLabel: string | undefined,
  osLegends: OsLegendMode,
  legendHex: string,
  aspect: number
): THREE.CanvasTexture {
  const main = mapDisplayLabel(code, label, osLegends, 'standard');
  const text = subLabel ? `${subLabel}  ${main}` : main;
  const key = `kc_front_${text}_${legendHex}_${aspect.toFixed(2)}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const h = 128;
  const [c, ctx] = makeCanvas(Math.round(Math.min(1024, h * aspect)), h);
  ctx.fillStyle = legendHex;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (/^[▲▼◀▶]$/.test(text)) drawArrow(ctx, text, c.width / 2, h / 2, h * 0.26);
  else if (/^[⌘⌥⇧⌫↵⇥⇪⌃]$/.test(text)) {
    ctx.font = `500 ${Math.round(h * 0.66)}px ${SYMBOL_FONT}`;
    ctx.fillText(text, c.width / 2, h / 2);
  } else {
    ctx.font = `600 ${Math.round(h * 0.62)}px ${LEGEND_FONT}`;
    ctx.fillText(text, c.width / 2, h / 2, c.width * 0.94);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  textureCache.set(key, tex);
  return tex;
}

export function getKeycapLegendTexture(
  code: string,
  label: string,
  subLabel: string | undefined,
  legendStyle: LegendStyle,
  osLegends: OsLegendMode,
  capHex: string,
  legendHex: string,
  widthU: number,
  topAspect: number,
  pattern: 'wood' | 'marble' | null = null
): THREE.CanvasTexture {
  const displayLabel = mapDisplayLabel(code, label, osLegends, legendStyle);
  const key = `kc_${code}_${displayLabel}_${subLabel ?? ''}_${legendStyle}_${osLegends}_${capHex}_${legendHex}_${widthU}_${topAspect.toFixed(2)}_${pattern}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const h = 256;
  const [c, ctx] = makeCanvas(Math.round(Math.min(1280, h * topAspect)), h);
  const cw = c.width;
  const ch = c.height;

  // The cap color runs to every edge: the side walls sample the border of this texture.
  ctx.fillStyle = capHex;
  ctx.fillRect(0, 0, cw, ch);

  if (pattern === 'wood') drawGrain(ctx, cw, ch, code);
  if (pattern === 'marble') drawVeins(ctx, cw, ch, code);

  if (legendStyle !== 'blank' && legendStyle !== 'front' && displayLabel) {
    ctx.fillStyle = legendHex;
    ctx.textBaseline = 'middle';

    const isIcon = /^[⌘⌥⇧⌫↵⇥⇪⌃▲▼◀▶]$/.test(displayLabel);
    const isArrow = /^[▲▼◀▶]$/.test(displayLabel);
    const draw = (text: string, size: number, x: number, y: number, weight = 500, family = LEGEND_FONT) => {
      ctx.font = `${weight} ${Math.round(ch * size)}px ${family}`;
      ctx.fillText(text, x, ch * y);
    };
    // Margins are measured from the cap's own height so legends line up across key widths.
    const left = ch * 0.17;

    if (isArrow) {
      drawArrow(ctx, displayLabel, cw / 2, ch / 2, ch * 0.13);
    } else if (isIcon) {
      ctx.textAlign = 'center';
      draw(displayLabel, 0.36, cw / 2, 0.52, 500, SYMBOL_FONT);
    } else if (legendStyle === 'large') {
      ctx.textAlign = 'center';
      const text = /^[A-Z]{3,}$/.test(displayLabel) ? displayLabel[0] + displayLabel.slice(1).toLowerCase() : displayLabel;
      const size = text.length === 1 ? 0.62 : 0.36;
      ctx.font = `600 ${Math.round(ch * size)}px ${LEGEND_FONT}`;
      draw(text, size * Math.min(1, (cw * 0.82) / ctx.measureText(text).width), cw / 2, 0.53, 600);
    } else if (legendStyle === 'centered') {
      ctx.textAlign = 'center';
      if (subLabel) {
        draw(subLabel, 0.25, cw / 2, 0.33);
        draw(displayLabel, 0.28, cw / 2, 0.68);
      } else if (displayLabel.length === 1) {
        draw(displayLabel, 0.42, cw / 2, 0.52);
      } else {
        const text = /^[A-Z]{3,}$/.test(displayLabel) ? displayLabel[0] + displayLabel.slice(1).toLowerCase() : displayLabel;
        ctx.font = `500 ${Math.round(ch * 0.235)}px ${LEGEND_FONT}`;
        draw(text, 0.235 * Math.min(1, (cw - left * 1.6) / ctx.measureText(text).width), cw / 2, 0.52);
      }
    } else if (legendStyle === 'minimal') {
      ctx.textAlign = 'center';
      draw(displayLabel.slice(0, 4), displayLabel.length > 1 ? 0.2 : 0.36, cw / 2, 0.52);
    } else if (subLabel) {
      ctx.textAlign = 'left';
      draw(subLabel, 0.27, left, 0.28);
      draw(displayLabel, 0.29, left, 0.69);
    } else if (displayLabel.length === 1) {
      ctx.textAlign = 'left';
      draw(displayLabel, 0.42, left, 0.35);
    } else {
      ctx.textAlign = 'left';
      const text = /^[A-Z]{3,}$/.test(displayLabel) ? displayLabel[0] + displayLabel.slice(1).toLowerCase() : displayLabel;
      ctx.font = `500 ${Math.round(ch * 0.235)}px ${LEGEND_FONT}`;
      const fit = Math.min(1, (cw - left * 1.6) / ctx.measureText(text).width);
      draw(text, 0.235 * fit, left, 0.33);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;

  if (textureCache.size > 540) {
    const first = textureCache.keys().next().value;
    if (first && first.startsWith('kc_')) {
      textureCache.get(first)?.dispose();
      textureCache.delete(first);
    }
  }
  textureCache.set(key, tex);
  return tex;
}

/** Status screen on a split half: white pixels on black glass. */
export function getScreenTexture(side: 'left' | 'right'): THREE.CanvasTexture {
  const key = `screen_${side}`;
  const cached = textureCache.get(key);
  if (cached) return cached;
  const [c, ctx] = makeCanvas(128, 320);
  ctx.fillStyle = '#050608';
  ctx.fillRect(0, 0, 128, 320);
  ctx.fillStyle = '#DDE6F2';
  ctx.textAlign = 'left';
  const line = (text: string, y: number, size: number, weight = 500) => {
    ctx.font = `${weight} ${size}px ${LEGEND_FONT}`;
    ctx.fillText(text, 16, y);
  };
  if (side === 'left') {
    line('Layer', 60, 24);
    line('Base', 98, 36, 700);
    line('Caps', 170, 24);
    line('Off', 208, 36, 700);
  } else {
    // A typing-speed trace
    [0.3, 0.5, 0.42, 0.7, 0.62, 0.86, 0.74, 0.95].forEach((v, i) => ctx.fillRect(16 + i * 12, 150 - v * 90, 8, v * 90));
    line('84', 212, 44, 700);
    line('wpm', 246, 24);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  textureCache.set(key, tex);
  return tex;
}
