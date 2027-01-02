/**
 * Builds the switch recordings in public/audio/packs from the Mechvibes sound packs.
 *
 * Each source key is one continuous recording of a full press: travel tick, bottom-out,
 * then a quieter top-out when the key returns. The packs' own down/up timings just split that
 * recording in half, so this script finds the two impacts itself and cuts around them.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const BASE_URL =
  'https://raw.githubusercontent.com/hainguyents13/mechvibes/main/soundpacks/keyboard';

const PACKS = [
  'cherrymx-black-pbt',
  'cherrymx-red-abs',
  'cherrymx-brown-pbt',
  'cherrymx-blue-pbt',
  'eg-oreo',
  'eg-crystal-purple',
  'topre-purple-hybrid-pbt',
];

const ALPHAS = ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyJ', 'KeyK', 'KeyL', 'KeyE', 'KeyT', 'KeyI', 'KeyN', 'KeyC'];
const LARGE = { space: 'Space', enter: 'Enter', shift: 'ShiftLeft', backspace: 'Backspace' };

const RATE = 44100;
const OUT_DIR = path.resolve('public/audio/packs');
/** A single 2 kHz cycle the engine looks for, so MP3 decoder delay can be measured and removed. */
const MARKER_SEC = 0.03;
const LEAD_SEC = 0.14;
const GAP_SEC = 0.03;
/** Kept short so the hit lands as soon as the key is pressed. */
const PRE_DOWN_SEC = 0.007;
const PRE_UP_SEC = 0.009;
const MAX_DOWN_SEC = 0.13;
const UP_SEC = 0.12;

const sec = (s) => Math.round(s * RATE);

function argmaxAbs(a, from, to) {
  let best = from;
  for (let i = Math.max(0, from); i < Math.min(a.length, to); i++) {
    if (Math.abs(a[i]) > Math.abs(a[best])) best = i;
  }
  return best;
}

function cut(src, start, len, fadeOutSec) {
  const out = new Float32Array(len);
  const fadeIn = sec(0.0015);
  const fadeOut = sec(fadeOutSec);
  for (let i = 0; i < len; i++) {
    let g = 1;
    if (i < fadeIn) g *= i / fadeIn;
    if (i > len - fadeOut) g *= Math.pow((len - i) / fadeOut, 1.6);
    out[i] = (src[start + i] ?? 0) * g;
  }
  return out;
}

/** Find the press and release impacts of one key and return a slice for each. */
function splitPress(audio, timing) {
  const start = sec(timing[0][0] / 1000);
  const end = sec((timing[1] ?? timing[0])[1] / 1000);
  const len = end - start;

  const down = argmaxAbs(audio, start, start + Math.round(len * 0.46));
  const up = argmaxAbs(audio, Math.max(down + sec(0.045), start + Math.round(len * 0.5)), end + sec(0.02));

  const downStart = down - sec(PRE_DOWN_SEC);
  const downLen = Math.min(sec(MAX_DOWN_SEC), up - sec(0.012) - downStart);
  return {
    down: { data: cut(audio, downStart, downLen, 0.022), peak: PRE_DOWN_SEC },
    up: { data: cut(audio, up - sec(PRE_UP_SEC), sec(UP_SEC), 0.04), peak: PRE_UP_SEC },
  };
}

const peakOf = (d) => Math.abs(d[argmaxAbs(d, 0, d.length)]);
const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

/** Even out uneven takes while keeping some of the natural key-to-key variation. */
function level(slices, target, keep = 0.35) {
  const mid = median(slices.map((s) => peakOf(s.data)));
  for (const s of slices) {
    const p = peakOf(s.data);
    const gain = (target / p) * Math.pow(p / mid, keep);
    const safe = Math.min(gain, 0.95 / p);
    s.data = s.data.map((v) => v * safe);
  }
}

async function download(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

async function buildPack(pack, tmp) {
  const config = JSON.parse((await download(`${BASE_URL}/${pack}/config.json`)).toString('utf8'));
  const defs = config.definitions;
  const srcFile = path.join(tmp, `${pack}.src`);
  fs.writeFileSync(srcFile, await download(`${BASE_URL}/${pack}/${path.basename(config.audio_file)}`));

  const raw = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-i', srcFile, '-ac', '1', '-ar', String(RATE), '-af', 'highpass=f=45', '-f', 'f32le', '-'],
    { maxBuffer: 1 << 28 }
  );
  const audio = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));

  const alpha = ALPHAS.filter((c) => defs[c]).map((c) => splitPress(audio, defs[c].timing));
  const large = Object.fromEntries(
    Object.entries(LARGE).map(([name, code]) => [name, splitPress(audio, defs[code].timing)])
  );

  // Releases sit well below presses on a real board; the engine applies the final balance.
  level(alpha.map((k) => k.down), 0.62);
  level(alpha.map((k) => k.up), 0.3);
  level(Object.values(large).map((k) => k.down), 0.68);
  level(Object.values(large).map((k) => k.up), 0.34);

  const parts = [];
  let cursor = sec(LEAD_SEC);
  const lead = new Float32Array(cursor);
  for (let i = 0; i < 22; i++) lead[sec(MARKER_SEC) - 5 + i] = 0.95 * Math.sin((i / 22) * Math.PI * 2);
  parts.push(lead);

  const place = ({ data, peak }) => {
    const entry = [cursor / RATE, data.length / RATE, peak].map((n) => Number(n.toFixed(4)));
    parts.push(data, new Float32Array(sec(GAP_SEC)));
    cursor += data.length + sec(GAP_SEC);
    return entry;
  };
  const placeKey = (k) => ({ down: place(k.down), up: place(k.up) });

  const entry = {
    file: `/audio/packs/${pack}.mp3`,
    alpha: alpha.map(placeKey),
    ...Object.fromEntries(Object.entries(large).map(([name, k]) => [name, placeKey(k)])),
  };

  const pcm = new Float32Array(cursor);
  let o = 0;
  for (const p of parts) {
    pcm.set(p, o);
    o += p.length;
  }

  const outFile = path.join(OUT_DIR, `${pack}.mp3`);
  execFileSync(
    'ffmpeg',
    ['-y', '-v', 'error', '-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', '-', '-b:a', '128k', outFile],
    { input: Buffer.from(pcm.buffer) }
  );
  console.log(`${pack}: ${alpha.length} alphas, ${(fs.statSync(outFile).size / 1024).toFixed(0)} KB`);
  return entry;
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'keebsim-audio-'));
try {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const entries = await Promise.all(PACKS.map(async (p) => [p, await buildPack(p, tmp)]));
  // Keep the packs that other scripts add.
  const manifestFile = path.join(OUT_DIR, 'manifest.json');
  const previous = fs.existsSync(manifestFile) ? JSON.parse(fs.readFileSync(manifestFile, 'utf8')) : {};
  const json = JSON.stringify({ ...previous, ...Object.fromEntries(entries) }, null, 2).replace(
    /\[\s+([\d.]+),\s+([\d.]+),\s+([\d.]+)\s+\]/g,
    '[$1, $2, $3]'
  );
  fs.writeFileSync(manifestFile, `${json}\n`);
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
