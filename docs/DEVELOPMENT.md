# KeebSim for developers

Runs entirely in the browser. Built with React, TypeScript, React Three Fiber, Tailwind CSS, Zustand and the Web Audio API.

## Where things are

- `src/components/Intro.tsx`: the introduction, which ends on the keyboard whole and then taken apart. A new visitor's ends on a 60% board. Shared build links skip it.
- `src/data/presets.ts`: the pre-made builds, drawn from their own settings.
- `vite.config.ts`: the public address used by the page's tags, `robots.txt` and `sitemap.xml`. On Vercel it follows the project's domain; set `SITE_URL` to override it.
- `index.html`: the title, description and link preview. The preview picture is `public/og.jpg`.

## How the sound works

Each key press layers two things:

1. A real switch recording (`public/audio/packs`), cut so its impact lands within a few milliseconds of the key press. Each key keeps its own take, so it always sounds like the same key.
2. A strike calculated from the build (`src/audio/modalSynth.ts`). The plate, case, mount, foam, keycaps and key size set which resonances ring and how long they last.

Seven recordings cover 162 switches, so each switch also has its own voice (`src/audio/switchVoice.ts`), worked out from its housing plastics, travel, spring weight and cushioning. It drives the strike and colors the recording.

Akko's switches (`src/data/moreSwitches.ts`) start from the sound Akko describes for each one, where it describes one, and `sound.test.ts` checks some of those comparisons. Their specs are from Akko's product pages, with estimates where a page is silent.

`src/audio/acousticProfile.ts` turns the build into tone settings and the scores shown in Sound test.

## How the look works

- `src/scene/geometries.ts` builds the keycaps, switches and case in code.
- `src/components/art` draws every illustration with one projection and one light (`iso.tsx`).
- The interface has no color of its own. Its one accent, `--build`, is your accent keycap.

## Development

```bash
npm install
npm run dev
```

```bash
npm test
npm run typecheck
npm run build
```

Rebuild the recordings from Mechvibes (needs `ffmpeg`):

```bash
npm run audio:build
```

Rebuild the public-domain recordings from Freesound (also needs `ffmpeg`):

```bash
npm run audio:build:cc0
```
