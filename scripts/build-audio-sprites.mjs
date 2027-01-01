import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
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

const PREFERRED_ALPHAS = ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyJ', 'KeyK'];
const SAMPLE_RATE = 44100;
const PAD_SEC = 0.03; // 30ms silent padding between slices to prevent MP3 bleed
const OUT_DIR = path.resolve('public/audio/packs');
const TMP_DIR = path.resolve('.tmp-audio');

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(TMP_DIR, { recursive: true });

function clampRange(pair, fallbackDurMs = 75) {
  if (!Array.isArray(pair) || pair.length < 2) return null;
  const startMs = Math.max(0, Number(pair[0]));
  let durMs = Number(pair[1]) - startMs;
  if (!Number.isFinite(startMs) || !Number.isFinite(durMs) || durMs <= 5) {
    durMs = fallbackDurMs;
  }
  durMs = Math.min(180, Math.max(28, durMs));
  return [startMs / 1000, durMs / 1000];
}

function pickKeyTiming(defs, code, fallbackList) {
  const entry = defs[code];
  if (entry && Array.isArray(entry.timing) && entry.timing.length > 0) {
    const down = clampRange(entry.timing[0], 85);
    const up = clampRange(entry.timing[1] ?? entry.timing[0], 55);
    if (down && up) return { down, up };
  }
  for (const fb of fallbackList) {
    const e = defs[fb];
    if (e && Array.isArray(e.timing) && e.timing.length > 0) {
      const down = clampRange(e.timing[0], 85);
      const up = clampRange(e.timing[1] ?? e.timing[0], 55);
      if (down && up) return { down, up };
    }
  }
  return null;
}

function createSliceWav(srcFile, startSec, durSec, outWav) {
  const fadeOutStart = Math.max(0.004, durSec - 0.004);
  const filter = [
    `afade=t=in:st=0:d=0.002`,
    `afade=t=out:st=${fadeOutStart.toFixed(4)}:d=0.004`,
    `apad=pad_dur=${PAD_SEC}`,
  ].join(',');

  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-hide_banner',
      '-loglevel',
      'error',
      '-ss',
      startSec.toFixed(4),
      '-t',
      durSec.toFixed(4),
      '-i',
      srcFile,
      '-ac',
      '1',
      '-ar',
      String(SAMPLE_RATE),
      '-af',
      filter,
      '-c:a',
      'pcm_s16le',
      outWav,
    ],
    { stdio: 'inherit' }
  );
}

function getWavDuration(wavPath) {
  const out = execFileSync(
    'ffprobe',
    [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'default=noprint_wrappers=1:nokey=1',
      wavPath,
    ],
    { encoding: 'utf8' }
  );
  return parseFloat(out.trim());
}

async function fetchToFile(url, dest) {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url}: ${res.status}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(dest, buf);
  return buf;
}

async function buildPack(pack) {
  console.log(`\nProcessing ${pack}...`);
  const packTmp = path.join(TMP_DIR, pack);
  fs.mkdirSync(packTmp, { recursive: true });

  const configUrl = `${BASE_URL}/${pack}/config.json`;
  const configRes = await fetch(configUrl);
  if (!configRes.ok) {
    throw new Error(`Failed config for ${pack}: ${configRes.status}`);
  }
  const config = await configRes.json();
  const audioFileName = config.audio_file || 'sound.ogg';
  const srcAudio = path.join(packTmp, audioFileName);

  await fetchToFile(`${BASE_URL}/${pack}/${audioFileName}`, srcAudio);

  const defs = config.definitions || config.defs || {};
  const allKeyCodes = Object.keys(defs).filter((k) => k.startsWith('Key'));
  const alphaCodes = [];
  for (const c of PREFERRED_ALPHAS) {
    if (defs[c]) alphaCodes.push(c);
  }
  for (const c of allKeyCodes) {
    if (alphaCodes.length >= 6) break;
    if (!alphaCodes.includes(c)) alphaCodes.push(c);
  }

  const slices = [];
  let cursor = 0;

  function addSlice(startSec, durSec) {
    const idx = slices.length;
    const wavPath = path.join(packTmp, `s_${idx.toString().padStart(2, '0')}.wav`);
    createSliceWav(srcAudio, startSec, durSec, wavPath);
    const totalSliceDur = getWavDuration(wavPath);
    const entry = [Number(cursor.toFixed(4)), Number(durSec.toFixed(4))];
    cursor += totalSliceDur;
    slices.push(wavPath);
    return entry;
  }

  const alphaDown = [];
  const alphaUp = [];
  for (const code of alphaCodes) {
    const t = pickKeyTiming(defs, code, allKeyCodes);
    if (!t) continue;
    alphaDown.push(addSlice(t.down[0], t.down[1]));
    alphaUp.push(addSlice(t.up[0], t.up[1]));
  }

  const spaceT = pickKeyTiming(defs, 'Space', alphaCodes);
  const enterT = pickKeyTiming(defs, 'Enter', ['NumpadEnter', ...alphaCodes]);
  const shiftT = pickKeyTiming(defs, 'ShiftLeft', ['ShiftRight', ...alphaCodes]);
  const backspaceT = pickKeyTiming(defs, 'Backspace', alphaCodes);

  const spaceDown = addSlice(spaceT.down[0], spaceT.down[1]);
  const spaceUp = addSlice(spaceT.up[0], spaceT.up[1]);
  const enterDown = addSlice(enterT.down[0], enterT.down[1]);
  const enterUp = addSlice(enterT.up[0], enterT.up[1]);
  const shiftDown = addSlice(shiftT.down[0], shiftT.down[1]);
  const shiftUp = addSlice(shiftT.up[0], shiftT.up[1]);
  const backspaceDown = addSlice(backspaceT.down[0], backspaceT.down[1]);
  const backspaceUp = addSlice(backspaceT.up[0], backspaceT.up[1]);

  const listPath = path.join(packTmp, 'concat.txt');
  fs.writeFileSync(listPath, slices.map((p) => `file '${p}'`).join('\n'));

  const outMp3 = path.join(OUT_DIR, `${pack}.mp3`);
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-hide_banner',
      '-loglevel',
      'error',
      '-f',
      'concat',
      '-safe',
      '0',
      '-i',
      listPath,
      '-ac',
      '1',
      '-ar',
      String(SAMPLE_RATE),
      '-b:a',
      '128k',
      '-write_xing',
      '0',
      outMp3,
    ],
    { stdio: 'inherit' }
  );

  const stat = fs.statSync(outMp3);
  console.log(`  -> ${pack}.mp3 (${(stat.size / 1024).toFixed(1)} KB, ${slices.length} slices)`);

  return {
    file: `/audio/packs/${pack}.mp3`,
    alphaDown,
    alphaUp,
    spaceDown,
    spaceUp,
    enterDown,
    enterUp,
    shiftDown,
    shiftUp,
    backspaceDown,
    backspaceUp,
  };
}

async function main() {
  const manifest = {};
  for (const pack of PACKS) {
    manifest[pack] = await buildPack(pack);
  }
  const manifestPath = path.join(OUT_DIR, 'manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  console.log(`\nWrote manifest to ${manifestPath}`);
  fs.rmSync(TMP_DIR, { recursive: true, force: true });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
