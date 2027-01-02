# KeebSim

**Build a mechanical keyboard on your screen, then hear it.**

[**Open KeebSim →**](https://keebsim-nli4.vercel.app)

It is free and runs in your web browser. There is nothing to install and no account to make.

![A keyboard being built in KeebSim, with the switch list on the left](docs/images/builder.jpg)

## What is it?

A mechanical keyboard is made of parts you can swap: the keys you touch, the switches under them, the case around them and a few layers in between. Each one changes how the keyboard looks and how it sounds.

KeebSim lets you try them before you spend any money. Pick the parts, look at your keyboard from any side, and type on it to listen.

![The same keyboard taken apart, with each layer named](docs/images/inside.jpg)

## How to use it

1. **Scroll through the first page.** It shows what is inside a keyboard. At the end, click the keyboard to start building.
2. **Change the parts** using the names along the top. Your keyboard updates straight away.
3. **Type on your own keyboard.** Every key you press is played back with the sound of your build.

On a phone, tap the keys on the screen, or press the play button.

## What you can change

| Part | What it is | Your choices |
| --- | --- | --- |
| Layout | How many keys, and how they are arranged | 12, from a number pad to full size, including split keyboards |
| Case | The shell | Aluminum, plastic, acrylic or walnut wood, in many colors |
| Switches | The mechanism under each key. It sets the feel and much of the sound | 162, from quiet to clicky |
| Keycaps | The tops your fingers touch | 16 shapes, many materials and 64 color sets, or paint your own |
| Inside | The layer holding the switches, soft padding and the parts that steady the wide keys | Mix and match to make it deeper, softer or sharper |
| Desk | What it sits on | Desk mats and lighting |

## Things worth trying

- **Sound test:** type a short passage, or compare two keyboards side by side.
- **Share:** send a link to your keyboard, save a picture of it, or get a list of its parts.
- **Pre-made builds:** open the menu at the top left to start from a finished keyboard.
- **More room:** the side panel and the typing box can both be hidden.

## How close is the sound?

The sounds start from recordings of real switches, then change with the parts you choose. Not every switch has a recording of its own, so many are close estimates. Use KeebSim to compare and explore, not as a promise of how one exact keyboard will sound. Headphones help.

## Found a problem, or have an idea?

Press the speech bubble button on the site. It opens a ready-filled report on GitHub, which needs a free GitHub account.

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

## For developers

```bash
npm install
npm run dev
```

More in [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Credits

Switch recordings are from [Mechvibes](https://mechvibes.com), © Hai Nguyen, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), and from public-domain (CC0) uploads on [Freesound](https://freesound.org). See [`public/audio/CREDITS.md`](./public/audio/CREDITS.md). Type is Instrument Sans and National Park, both under the SIL Open Font License.
