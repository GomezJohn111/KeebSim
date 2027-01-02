/**
 * Builds the packs cut from public-domain (CC0) recordings on Freesound and adds them to the manifest.
 *
 * These are recordings of someone typing, not one take per key, so the script picks the keystrokes
 * that stand clear of their neighbours: louder ones stand for presses, quiet ones for releases, and
 * the deepest presses go to the wide keys. See public/audio/CREDITS.md for who recorded what.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const PACKS = {
  'cc0-mx-clear': '412/412926_6895079',
  'cc0-mx-silent': '572/572978_12523644',
  'cc0-gateron-red': '583/583085_10081667',
  'cc0-gateron-black': '643/643559_9129912',
  'cc0-gateron-blue': '755/755222_16348965',
  'cc0-baby-kangaroo': '686/686168_11130549',
  'cc0-box-jade': '643/643558_9129912',
};

const RATE = 44100;
const OUT_DIR = path.resolve('public/audio/packs');
const MARKER_SEC = 0.03;
const LEAD_SEC = 0.14;
const GAP_SEC = 0.03;
const PRE_DOWN_SEC = 0.007;
const PRE_UP_SEC = 0.009;
const MAX_DOWN_SEC = 0.13;
const UP_SEC = 0.12;
const ALPHA_COUNT = 12;

const sec = (s) => Math.round(s * RATE);
const peakOf = (d) => d.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

/** Every impact in the recording: where it peaks and how hard it is. */
function findHits(audio) {
  const step = sec(0.001);
  const env = [];
  for (let i = 0; i + step <= audio.length; i += step) env.push(peakOf(audio.subarray(i, i + step)));
  const sorted = [...env].sort((a, b) => a - b);
  const floor = sorted[Math.floor(sorted.length * 0.3)] + 1e-6;
  const top = sorted[Math.floor(sorted.length * 0.995)];
  const threshold = Math.max(floor * 5, top * 0.1);

  const hits = [];
  for (let i = 0; i < env.length; i++) {
    if (env[i] <= threshold || Math.max(0, ...env.slice(Math.max(0, i - 25), i)) >= env[i] * 0.55) continue;
    let j = i;
    for (let k = i; k < Math.min(env.length, i + 12); k++) if (env[k] > env[j]) j = k;
    // The exact sample, so the slice is lined up as precisely as the Mechvibes ones.
    let at = j * step;
    for (let s = j * step; s < (j + 1) * step; s++) if (Math.abs(audio[s]) > Math.abs(audio[at])) at = s;
    hits.push({ at, onset: i * step, amp: env[j] });
    i = j + 35;
  }
  return hits;
}

/** How much of the sound is fast movement: low for a deep hit, high for a bright tick. */
function brightness(data) {
  let diff = 0;
  let total = 1e-9;
  for (let i = 1; i < data.length; i++) {
    diff += (data[i] - data[i - 1]) ** 2;
    total += data[i] ** 2;
  }
  return diff / total;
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

/** One slice per hit, stopping short of the next one. */
function slice(audio, hits, i, pre, max) {
  const hit = hits[i];
  const start = hit.at - sec(pre);
  const next = hits[i + 1]?.onset ?? audio.length;
  const len = Math.min(sec(max), next - sec(0.006) - start);
  if (start < 0 || len < sec(0.045)) return null;
  const data = cut(audio, start, len, Math.min(0.022, len / RATE / 3));
  // How loud the moment before the hit is, against the hit itself: a clean start scores near zero.
  const before = peakOf(audio.subarray(Math.max(0, start - sec(0.025)), Math.max(1, start - sec(0.004))));
  // A second strong hit inside the slice means two keys ran together.
  const after = peakOf(data.subarray(sec(pre + 0.028))) / hit.amp;
  return { data, peak: pre, amp: hit.amp, at: hit.at, len, mess: before / hit.amp + after };
}

/** The cleanest, longest slices whose loudness falls inside a band of the recording's own range. */
function pick(candidates, from, to, count) {
  const amps = candidates.map((c) => c.amp).sort((a, b) => a - b);
  const lo = amps[Math.floor((amps.length - 1) * from)];
  const hi = amps[Math.floor((amps.length - 1) * to)];
  return candidates
    .filter((c) => c.amp >= lo && c.amp <= hi)
    .sort((a, b) => b.len / RATE - b.mess * 0.25 - (a.len / RATE - a.mess * 0.25))
    .slice(0, count);
}

function level(slices, target, keep = 0.35) {
  const mid = median(slices.map((s) => peakOf(s.data)));
  for (const s of slices) {
    const p = peakOf(s.data);
    const gain = (target / p) * Math.pow(p / mid, keep);
    const safe = Math.min(gain, 0.95 / p);
    s.out = s.data.map((v) => v * safe);
  }
}

async function buildPack(pack, source, tmp) {
  const url = `https://cdn.freesound.org/previews/${source}-hq.mp3`;
  const res = await fetch(url, { headers: { 'User-Agent': 'keebsim-pack-builder' } });
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  const srcFile = path.join(tmp, `${pack}.src`);
  fs.writeFileSync(srcFile, Buffer.from(await res.arrayBuffer()));

  const raw = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-i', srcFile, '-ac', '1', '-ar', String(RATE), '-af', 'highpass=f=60,afftdn=nr=10:nf=-45', '-f', 'f32le', '-'],
    { maxBuffer: 1 << 28 }
  );
  const audio = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
  const hits = findHits(audio);

  const downs = hits.map((_, i) => slice(audio, hits, i, PRE_DOWN_SEC, MAX_DOWN_SEC)).filter(Boolean);
  // The deepest of the firm presses stand in for the stabilized keys.
  const wide = pick(downs, 0.5, 0.97, ALPHA_COUNT + 8)
    .sort((a, b) => brightness(a.data) - brightness(b.data))
    .slice(0, 4);
  const alpha = pick(downs.filter((d) => !wide.includes(d)), 0.4, 0.92, ALPHA_COUNT);
  const used = new Set([...wide, ...alpha].map((s) => s.at));
  const ups = pick(
    hits.map((_, i) => slice(audio, hits, i, PRE_UP_SEC, UP_SEC)).filter((s) => s && !used.has(s.at)),
    0.05,
    0.45,
    ALPHA_COUNT
  );
  if (alpha.length < 6 || wide.length < 4 || ups.length < 4) {
    throw new Error(`${pack}: too few clean keystrokes (${alpha.length} presses, ${wide.length} wide, ${ups.length} releases)`);
  }

  level(alpha, 0.62);
  level(ups, 0.3);
  level(wide, 0.68);

  const parts = [];
  let cursor = sec(LEAD_SEC);
  const lead = new Float32Array(cursor);
  for (let i = 0; i < 22; i++) lead[sec(MARKER_SEC) - 5 + i] = 0.95 * Math.sin((i / 22) * Math.PI * 2);
  parts.push(lead);

  const placed = new Map();
  const place = (s) => {
    if (!placed.has(s)) {
      placed.set(s, [cursor / RATE, s.out.length / RATE, s.peak].map((n) => Number(n.toFixed(4))));
      parts.push(s.out, new Float32Array(sec(GAP_SEC)));
      cursor += s.out.length + sec(GAP_SEC);
    }
    return placed.get(s);
  };

  const [space, enter, shift, backspace] = wide.map((s, i) => ({ down: place(s), up: place(ups[i % ups.length]) }));
  const entry = {
    file: `/audio/packs/${pack}.mp3`,
    alpha: alpha.map((s, i) => ({ down: place(s), up: place(ups[i % ups.length]) })),
    space,
    enter,
    shift,
    backspace,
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
  console.log(`${pack}: ${hits.length} hits, ${alpha.length} presses, ${ups.length} releases, ${(fs.statSync(outFile).size / 1024).toFixed(0)} KB`);
  return entry;
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'keebsim-cc0-'));
try {
  const manifestFile = path.join(OUT_DIR, 'manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
  for (const [pack, source] of Object.entries(PACKS)) manifest[pack] = await buildPack(pack, source, tmp);
  const json = JSON.stringify(manifest, null, 2).replace(/\[\s+([\d.]+),\s+([\d.]+),\s+([\d.]+)\s+\]/g, '[$1, $2, $3]');
  fs.writeFileSync(manifestFile, `${json}\n`);
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
