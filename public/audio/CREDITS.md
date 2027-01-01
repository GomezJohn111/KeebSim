# Audio Credits & Attribution

KeebSim uses real mechanical keyboard switch recordings layered with a custom real-time Web Audio DSP mod chain.

## Base Switch Recordings (CC BY 4.0)

- **Keyboard sounds from Mechvibes** (https://mechvibes.com)
- **Author:** Hai Nguyen
- **License:** Creative Commons Attribution 4.0 International (CC BY 4.0) — https://creativecommons.org/licenses/by/4.0/
- **Source repository:** https://github.com/hainguyents13/mechvibes (`soundpacks/keyboard/`)
- **Packs included (trimmed into lightweight MP3 sprites via `scripts/build-audio-sprites.mjs`):**
  - `cherrymx-black-pbt`
  - `cherrymx-red-abs`
  - `cherrymx-brown-pbt`
  - `cherrymx-blue-pbt`
  - `eg-oreo`
  - `eg-crystal-purple`
  - `topre-purple-hybrid-pbt`

**Changes made to the recordings:** each key press and release was cut at its real impact, levels were evened out between takes, and the result was packed into one MP3 per switch.

All acoustic modification layers (case resonance, plate brightness, foam damping, PE switch pad pop, Tempest tape mod warmth, hand-lube smoothing, stabilizer wire rattle, click-bar transients, and rotary knob detents) are calculated from the build and synthesized in the browser.
