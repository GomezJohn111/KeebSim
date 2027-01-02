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

## Switch Recordings in the Public Domain (CC0 1.0)

Recordings from [Freesound](https://freesound.org), dedicated to the public domain by their authors (https://creativecommons.org/publicdomain/zero/1.0/). Credit is not required; they are listed so each can be checked. Built by `scripts/build-freesound-packs.mjs`.

| Pack | Switch in KeebSim | What the author recorded | Source |
|---|---|---|---|
| `cc0-mx-clear` | Cherry MX Clear | Keys on Cherry MX Clear switches | [humi74, 412926](https://freesound.org/people/humi74/sounds/412926/) |
| `cc0-mx-silent` | Cherry MX Silent Red | Fast typing on an "mx cherry silent" keyboard (red or black not stated) | [bonesawmgraw, 572978](https://freesound.org/people/bonesawmgraw/sounds/572978/) |
| `cc0-gateron-red` | Gateron G Pro Red | GMMK TKL with Gateron Red (variant not stated) | [IRF1010N, 583085](https://freesound.org/people/IRF1010N/sounds/583085/) |
| `cc0-gateron-black` | Gateron G Pro Black | Gateron Black keyboard (variant not stated) | [el_boss, 643559](https://freesound.org/people/el_boss/sounds/643559/) |
| `cc0-gateron-blue` | Gateron G Pro Blue | Anne Pro 2 with Gateron Blue (variant not stated) | [forfii, 755222](https://freesound.org/people/forfii/sounds/755222/) |
| `cc0-baby-kangaroo` | Gateron Baby Kangaroo | NuPhy 95 with Gateron Baby Kangaroo | [redpanda69, 686168](https://freesound.org/people/redpanda69/sounds/686168/) |
| `cc0-box-jade` | Kailh Box Jade | Keyboard with Kailh Jade switches | [el_boss, 643558](https://freesound.org/people/el_boss/sounds/643558/) |

**Changes made to the recordings:** background noise was reduced, single keystrokes were picked out of the typing, levels were evened out, and each set was packed into one MP3. Quiet keystrokes stand for key releases and the deepest presses for the wide keys.

All acoustic modification layers (case resonance, plate brightness, foam damping, PE switch pad pop, Tempest tape mod warmth, hand-lube smoothing, stabilizer wire rattle, click-bar transients, and rotary knob detents) are calculated from the build and synthesized in the browser.
