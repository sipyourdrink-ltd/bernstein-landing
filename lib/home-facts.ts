// This counts selectable names, including aliases, in the CLI release.
// The adapter catalogue counts distinct implementations instead.
export const SELECTABLE_CLI_NAMES = 55;

export type HomeStats = {
  stars: number | null;
  closed_prs: number | null;
  contributors: number | null;
  postCount: number;
};

export const RADIO_STREAMS = {
  valve: 'https://patefona.com/radio-world-warm.mp3',
  clean: 'https://patefona.com/radio-world.mp3',
} as const;
