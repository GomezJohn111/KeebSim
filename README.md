# KeebSim

Build a custom mechanical keyboard in 3D and hear how every part changes its sound. Runs entirely in the browser. Built with React, TypeScript, React Three Fiber, Tailwind CSS, Zustand and the Web Audio API.

## What you see first

A short introduction (`src/components/Intro.tsx`) that ends on the keyboard taken apart, with each layer named. Clicking it closes it up and opens the builder, and the arrow at the top left goes back. Its parts can be clicked to swap them, and the change carries into the build. Shared build links skip it. The pre-made builds at the top left are drawn from their own settings (`src/data/presets.ts`).

The side panel and the sound test's typing area can be hidden. The speech bubble button opens a filled-in GitHub issue for bug reports and suggestions.

## What you can change

- **Layout:** 12 layouts from a number pad to full size, including Alice and two splits, in full height or low profile.
- **Case:** aluminum, polycarbonate, stacked acrylic, walnut or ABS, with color, finish and mount.
- **Switches:** 162 switches drawn from photos and specs of the real ones, with an interactive cutaway, force curve, lube and films.
- **Keycaps:** sixteen profiles, in PBT, ABS, clear polycarbonate, ceramic, pudding, POM, wood, metal, jelly, frosted or marble, 64 colorways, row fades among them, side-printed, centered or large legends, per-key painting, Mac or Windows legends and ten artisan Escape keys.
- **Inside:** plate, foams, PE pad, tape and stabilizers.
- **Desk:** surface and lighting.

**Sound test** has a typing passage, sample patterns and a side-by-side comparison of two builds. **Share** gives you a link, an image or a parts list, and saves builds in the browser.

## Shortcuts

| Key | Action |
| --- | --- |
| `[` `]` | Previous or next switch (Switches open) |
| `E` | Exploded view |
| `K` | Hide keycaps |
| `X` | See-through case |
| `1` to `5` | Camera angles |
| `⌘Z` / `⇧⌘Z` | Undo / redo |
| `⌘\` | Hide the panel |
| `?` | Show shortcuts |

Every other key plays.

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

## Credits

Switch recordings are from [Mechvibes](https://mechvibes.com), © Hai Nguyen, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), and from public-domain (CC0) uploads on [Freesound](https://freesound.org). See [`public/audio/CREDITS.md`](./public/audio/CREDITS.md). Type is Instrument Sans and National Park, both under the SIL Open Font License.
