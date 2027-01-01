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

export function getWoodTexture(baseHex = '#6D4C37'): THREE.CanvasTexture {
  const key = `wood_${baseHex}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 2) {
    const wave = Math.sin(y * 0.04) * 8 + Math.sin(y * 0.13) * 3;
    ctx.strokeStyle =
      y % 6 === 0
        ? 'rgba(22, 12, 6, 0.16)'
        : 'rgba(255, 226, 196, 0.06)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 32) {
      ctx.lineTo(x, y + Math.sin((x + wave) * 0.02) * 3.5);
    }
    ctx.stroke();
  }

  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.06)' : 'rgba(255,240,220,0.04)';
    const rx = Math.random() * 512;
    const ry = Math.random() * 512;
    ctx.fillRect(rx, ry, 14 + Math.random() * 48, 1);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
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

export function getKeycapLegendTexture(
  code: string,
  label: string,
  subLabel: string | undefined,
  legendStyle: LegendStyle,
  osLegends: OsLegendMode,
  capHex: string,
  legendHex: string,
  widthU: number,
  heightU: number
): THREE.CanvasTexture {
  const displayLabel = mapDisplayLabel(code, label, osLegends, legendStyle);
  const key = `kc_${code}_${displayLabel}_${subLabel ?? ''}_${legendStyle}_${osLegends}_${capHex}_${legendHex}_${widthU}_${heightU}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const aspect = Math.max(0.75, Math.min(4.5, widthU / heightU));
  const w = Math.round(256 * aspect);
  const h = 256;
  const [c, ctx] = makeCanvas(Math.min(w, 640), h);
  const cw = c.width;
  const ch = c.height;

  ctx.fillStyle = capHex;
  ctx.fillRect(0, 0, cw, ch);

  const grad = ctx.createRadialGradient(cw * 0.5, ch * 0.45, ch * 0.1, cw * 0.5, ch * 0.5, Math.max(cw, ch) * 0.68);
  grad.addColorStop(0, 'rgba(255,255,255,0.065)');
  grad.addColorStop(1, 'rgba(0,0,0,0.075)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, cw, ch);

  const sfFont = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Plus Jakarta Sans", "Inter", sans-serif';

  if (legendStyle !== 'blank' && displayLabel) {
    ctx.fillStyle = legendHex;
    ctx.textBaseline = 'middle';

    const isIcon = /^[⌘⌥⇧⌫↵⇥⇪⌃▲▼◀▶]$/.test(displayLabel);
    const isAlphaSingle = displayLabel.length === 1 && !subLabel && !isIcon;

    if (legendStyle === 'minimal' || isIcon) {
      ctx.textAlign = 'center';
      if (isIcon) {
        ctx.font = `500 ${Math.round(ch * 0.36)}px ${sfFont}`;
        ctx.fillText(displayLabel, cw * 0.5, ch * 0.52);
      } else if (displayLabel.length > 1) {
        ctx.font = `600 ${Math.round(ch * 0.185)}px ${sfFont}`;
        ctx.fillText(displayLabel.slice(0, 4), cw * 0.5, ch * 0.52);
      } else {
        ctx.font = `600 ${Math.round(ch * 0.34)}px ${sfFont}`;
        ctx.fillText(displayLabel, cw * 0.5, ch * 0.5);
      }
    } else if (subLabel) {
      ctx.textAlign = 'left';
      ctx.font = `600 ${Math.round(ch * 0.21)}px ${sfFont}`;
      ctx.globalAlpha = 0.7;
      ctx.fillText(subLabel, cw * 0.19, ch * 0.31);
      ctx.globalAlpha = 1;
      ctx.font = `600 ${Math.round(ch * 0.27)}px ${sfFont}`;
      ctx.fillText(displayLabel, cw * 0.19, ch * 0.63);
    } else if (isAlphaSingle) {
      ctx.textAlign = 'left';
      ctx.font = `600 ${Math.round(ch * 0.33)}px ${sfFont}`;
      ctx.fillText(displayLabel, cw * 0.2, ch * 0.4);
    } else {
      ctx.textAlign = widthU >= 1.5 ? 'left' : 'center';
      const fontSize = displayLabel.length >= 6 ? 0.165 : displayLabel.length >= 4 ? 0.185 : 0.22;
      ctx.font = `600 ${Math.round(ch * fontSize)}px ${sfFont}`;
      ctx.fillText(displayLabel, widthU >= 1.5 ? cw * 0.14 : cw * 0.5, ch * 0.45);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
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
