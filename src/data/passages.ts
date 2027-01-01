export interface TypingPassage {
  id: string;
  title: string;
  source: string;
  text: string;
}

export const TYPING_PASSAGES: TypingPassage[] = [
  {
    id: 'alice',
    title: 'Alice in Wonderland',
    source: 'Lewis Carroll',
    text: 'The rabbit-hole went straight on like a tunnel for some way, and then dipped suddenly down, so suddenly that Alice had not a moment to think about stopping herself.',
  },
  {
    id: 'acoustics',
    title: 'Craft of the Thock',
    source: 'KeebSim Notes',
    text: 'Poron foam tames the hollow echo inside machined aluminum, while a thin sheet of PE switch pad brings out that crisp, marbly mid-range pop on every single keystroke.',
  },
  {
    id: 'dracula',
    title: 'Dracula',
    source: 'Bram Stoker',
    text: 'I am longing to be with you, and by the sea, where we can talk together freely and build our castles in the air with quiet confidence.',
  },
  {
    id: 'cadence',
    title: 'Space & Mod Check',
    source: 'Acoustic Test',
    text: 'quick brown fox jumps over the lazy dog while testing spacebar return, crisp shifts, and steady rhythm across every alpha row.',
  },
];
