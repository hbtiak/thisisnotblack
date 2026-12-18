export interface DailyPuzzle {
  id: number;
  clue: string;
  secretAnswer: string;
  acceptedConcepts: string[];
  imageUrl: string;
  narratorContext: string;
  hints: [string, string];
}

export const PUZZLES: DailyPuzzle[] = [
  {
    id: 42,
    clue: "You are looking at a winter storm at midnight.",
    secretAnswer: "A shaken snow globe in a dark room",
    acceptedConcepts: [
      "snow globe",
      "snowglobe",
      "glass ball with snow",
      "miniature winter globe",
    ],
    imageUrl: "/hidden-riddle.svg",
    narratorContext:
      "It looks like a vast blizzard at midnight, but it is actually a miniature glass snow globe sitting on a dark table.",
    hints: [
      "Look at the scale. You could hold this entire blizzard in one hand.",
      "Shake it up, set it on a shelf, and watch the glass.",
    ],
  },
];

export const TODAYS_PUZZLE = PUZZLES[0];
