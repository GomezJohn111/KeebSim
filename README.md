# KeebSim

A minimalist, Apple HIG-inspired, 100% client-side **3D Mechanical Keyboard Mod Simulator & Sound Tester** built with React, TypeScript, Three.js (React Three Fiber), Tailwind CSS, Zustand, and the Web Audio API.

## Features

- **Borderless Floating 3D Studio:** Zero borders or focus rings around the keyboard stage. Defaults to a pure floating studio surface (`Floating Studio`), with optional Woven Cloth, Wool Felt, Bare Wood Desk, and Tempered Glass deskmats.
- **Museum-Grade Procedural 3D Hardware:**
  - **6 ANSI Layouts:** `60%`, `65%`, `75%` (with fluted knurled rotary knob — click to mute, scroll for volume), `TKL (80%)`, `96% (1800)`, and `Full-Size (100%)`.
  - **Cases & Mounts:** Aluminum 6063, clearcoat Polycarbonate, 4-layer Stacked Acrylic, Walnut Wood, ABS + finishes, Gasket / Top / Tray mount hardware, rear recessed USB-C port frame, silicone feet, machined brass bottom weight, Force Break silicone pads, and X-Ray translucency.
  - **Plates & Acoustic Mods:** Aluminum, Brass, Polycarbonate, FR4 (gold perimeter), POM, Carbon Fiber; Poron / EVA / Silicone case foam, Plate foam, PE switch pad, and 1–3 stacked Tempest painter's tape layers.
  - **Genuine MX Hardware:** Tapered switch top housings, extruded `+` MX cross stems with live per-key depression animation, switch film seams, and stabilizer assemblies with Holee cushion pads.
  - **Keycaps & Artisans:** Cherry / OEM / SA / XDA profiles, PBT / ABS, **convex domed ergonomic spacebars**, physical 3D **homing bars** (`F`, `J`, `Numpad 5`), **Mac (`⌘ ⌥`) / Windows** glyph legends, Standard / Minimal / Blank styles, 10 enthusiast colorway presets, zone coloring, **click-and-drag Per-Key Paint Brush & Eraser**, and 4 sculpted 3D Artisan Esc keycaps.
  - **Smart Auto-Peek + Exploded View + 5 Camera Presets:** Internal tabs smoothly lift covering layers so you see each mod happen live; press `E` for Exploded View, `X` for X-Ray, and `1`–`5` for Studio / Top-Down / Side / Close-Up / Underside camera angles.
- **12 Switch Archetypes & Hybrid Web Audio Engine:**
  - Real **CC BY 4.0** switch recordings (Mechvibes) packed into lightweight MP3 sprites (~276 KB total), pre-fetched silently before first gesture and processed through a leak-free shared `ConvolverNode` return bus + real-time DSP mod chain (pitch contour, 3-band EQ, cavity IR, PE marbly pop, case ping, click-bar snap, tactile bump, stabilizer wire rattle, stereo panning, key-down & key-up, and live FFT spectrum + waveform).
  - Switch archetypes: Alpaca, Gateron Milky Yellow Pro, Black Ink V2, Cherry MX Black, NK Cream, Oil King, Boba U4T, Holy Panda, MX Brown, Box Navy, MX Blue, and Silent Red (+ Hand-Lubed & Filmed mods).
- **Sound Test Focus Mode:** Editorial typing test with WPM/ACC, 4 Auto-Play demo patterns (`Cadence`, `Fast`, `Stabs`, `Slow`), instant **A/B Mod Compare**, 5-bar Acoustic Signature (`Thock`, `Clack`, `Creamy`, `Poppy`, `Quiet`), live waveform, and dynamic Acoustic Insights + estimated physical weight.
- **Apple HIG Productivity:** Two-column floating macOS Inspector (collapsible via `⌘\`), inset grouped controls, green toggle switches, inline `Test Tap` / `Test Space` audition buttons, full **Undo/Redo** (`⌘Z` / `⇧⌘Z`), Keyboard Shortcuts sheet (`?`), Light & Dark Studio modes, and responsive iOS-style mobile bottom sheet.
- **Save & Share:** Curated starter presets, `localStorage` build library, shareable `#build=` URL hashes, copyable text spec sheet, and high-DPI **PNG Build Spec Card** export.

## Local Development

```bash
npm install
npm run dev
```

Verify types, run unit tests, and build for production:

```bash
npm test
npm run typecheck
npm run build
```

Rebuild lightweight MP3 switch sprites from Mechvibes (requires `ffmpeg`):

```bash
npm run audio:build
```

## Credits

- Base switch recordings: **Keyboard sounds from [Mechvibes](https://mechvibes.com)** — Copyright © Hai Nguyen, licensed under **CC BY 4.0**. See [`public/audio/CREDITS.md`](./public/audio/CREDITS.md).
