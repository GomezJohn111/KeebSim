# KeebSim

A minimalist, 100% client-side **3D Mechanical Keyboard Mod Simulator & Sound Tester** built with React, TypeScript, Three.js (React Three Fiber), Tailwind CSS, Zustand, and the Web Audio API.

## Features

- **Procedural 3D PBR Keyboard Engine:** Parametrically generated cases, bezels, mounting hardware, foams, Tempest tape mod strips, plates, `InstancedMesh` switches, stabilizers, sculpted keycaps, knurled rotary knob, and 3D artisan Esc keycaps.
- **6 ANSI Layouts:** `60%`, `65%`, `75%` (with optional rotary knob), `TKL (80%)`, `96% (1800)`, and `Full-Size (100%)`.
- **Smart Auto-Peek + Exploded View + X-Ray:** Internal tabs (`Switches`, `Stabs`, `Plate`, `Mods`) smoothly lift covering layers so you see every mod live in 3D, with a manual `Exploded` view (labeled layers) and `X-Ray` translucent case toggle.
- **Complete Acoustic Mod Catalog:**
  - Cases & Mounts: Aluminum, Polycarbonate, Stacked Acrylic, Walnut Wood, ABS + finishes + Gasket / Top / Tray mount.
  - Plates: Aluminum, Brass, Polycarbonate, FR4, POM, Carbon Fiber.
  - Foams & Mods: Poron / EVA / Silicone case foam, Plate foam, PE switch pad, Tempest tape mod (1–3 layers), Force Break mod.
  - 10 Switch Archetypes: Alpaca, Gateron Black Ink V2, NK Cream, Oil King, Boba U4T, Holy Panda, Cherry MX Brown, Kailh Box Navy, Cherry MX Blue, Cherry Silent Red + Hand-Lubed & Switch Film toggles.
  - Stabilizers: Stock (wire rattle) vs. Lubed & Tuned vs. Holee / Band-Aid mod.
  - Keycaps: Cherry / OEM / SA / XDA profiles, PBT / ABS, 8 colorway presets, zone coloring, Per-Key Paint tool, Standard / Minimal / Blank legends, and 4 sculpted 3D Artisan Esc keycaps.
  - RGB Lighting (per-key Static/Breathing/Rainbow/Reactive + case underglow) & 4 Deskmat surfaces.
- **Hybrid Web Audio Engine:** Real CC BY 4.0 switch recordings layered with a real-time DSP mod chain (pitch, EQ, cavity convolution IR, PE pop, case ping, click-bar snap, stabilizer wire rattle, stereo panning, key-down & key-up, and FFT spectrum visualizer).
- **Sound Test Focus Mode:** Editorial minimalist typing test with WPM/ACC, Auto-Play Demo, A/B snapshot comparison (flips both 3D keyboard & live sound!), and Acoustic Signature scores (`Thock`, `Clack`, `Creamy`, `Poppy`, `Quiet`).
- **Save & Share:** Curated starter presets, `localStorage` build library, shareable `#build=...` URL hashes, copyable spec sheet text, and exportable high-DPI **PNG Build Spec Card**.

## Local Development

```bash
npm install
npm run dev
```

To verify types and build for production:

```bash
npm run typecheck
npm run build
```

To rebuild the lightweight MP3 switch sprites from Mechvibes (requires `ffmpeg`):

```bash
npm run audio:build
```

## Credits

- Base switch recordings: **Keyboard sounds from [Mechvibes](https://mechvibes.com)** — Copyright © Hai Nguyen, licensed under **CC BY 4.0**. See [`public/audio/CREDITS.md`](./public/audio/CREDITS.md).
