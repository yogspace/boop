import type { Difficulty } from "@/features/words/word";
import type { Level } from "./card";

/** What Kritzel-Omen's rules and pages tell each other. Client-safe. */

export const ROUNDS = { min: 3, max: 10, usual: 4 } as const;
/** The time to draw, in seconds. */
export const DRAW_TIME = { min: 20, max: 120, step: 10, usual: 90 } as const;
export const PLAYERS = { min: 2, max: 8 } as const;
/** So many new words each may suggest after a game. */
export const IDEAS = 3;

/** “Who” struck a word when a turn ran out of time. */
export const CHANCE = "chance";

export type Phase =
  | "lobby"
  /** Counting down to a round – the last chance to change one's card. */
  | "ready"
  /** Everyone draws their word. */
  | "draw"
  /** In turn, everyone strikes a word nobody drew. */
  | "guess"
  /** Who drew what. */
  | "reveal"
  /** The game is over. Whoever likes suggests new words and votes for one. */
  | "end";

export type Player = {
  id: string;
  name: string;
  color: number;
  avatar: number;
};

export type Drawing = Player & {
  seed: number;
  level: Level;
  /** How far the card was turned, in degrees. */
  angle: number;
  ink: number[];
  /** Only once it is revealed. */
  word?: string;
};

export type TableWord = {
  word: string;
  mine: boolean;
  /** Who struck it – or `CHANCE`. */
  struck: string | null;
  /** Who drew it, or null for nobody – only once it is revealed. */
  by?: string | null;
};

export type Suggestion = {
  id: number;
  word: string;
  /** Who had the idea. */
  by: Player;
  /** By member; some may have left since. */
  voters: string[];
};

/** What someone was best at in a game – or several, together. */
export type Trophy = {
  kind: /** Most rounds with the hardest card – so many. */
    | "hard"
    /** Done first – after so many seconds, on average. */
    | "quick"
    /** Struck the most words nobody drew – so many. */
    | "right"
    /** Painted the most – so many pieces. */
    | "busy"
    /** Drew what others took for not drawn the most – so often. */
    | "riddle";
  who: Player[];
  value: number;
};

/** What became of the winning word. */
export type Outcome = "sent" | "known" | "before" | "failed";

export type KoView = {
  phase: Phase;
  /** So many milliseconds until it goes on by itself, as this was sent. */
  timeLeft: number | null;
  /** No clock runs – or none will, once this round is over. */
  paused: boolean;
  /** Who did nothing in this round and is out, by name. */
  asleep: string[];
  /** Why the game is back here, or the round begins again. */
  note: "fewPlayers" | "fewDrawings" | null;
  round: number;
  rounds: number;
  /** The time to draw, in seconds. */
  drawTime: number;
  /** Which words the game has. */
  difficulty: Difficulty;
  /** Mistakes per round played. */
  mistakes: number[];
  /** The team wins with fewer mistakes than this. */
  limit: number;
  /** Your own card – it stays from round to round, unless you change it
   * between two. */
  card: { seed: number; level: Level };
  /**
   * What everybody painted on the card in the lobby (`packPaint`), after so
   * many strokes. Null once the game is on.
   */
  paint: { strokes: number; runs: number[] } | null;
  /** In this round (not: joined in the middle of it). */
  playing: boolean;
  word: string | null;
  /** One's drawing, and how far one's card is turned for it. */
  ink: number[];
  angle: number;
  /** Who is in the round, and who is done. */
  players: (Player & { done: boolean })[];
  drawings: Drawing[];
  table: TableWord[];
  /** All drawings of the game, only once it is over. */
  gallery: (Drawing & { word: string; round: number })[];
  /** Who was best at what, only once the game is over. */
  trophies: Trophy[];
  /** Whose turn it is; `open`: they are away, anyone may. */
  turn: { id: string; open: boolean } | null;
  /** New words for the game, and who is for which. */
  suggestions: Suggestion[];
  /** What was voted for, once the vote is over. */
  winner: { id: number; votes: number; outcome: Outcome } | null;
};

/** A stroke on the lobby's card, passed on by itself. */
export type KoPass = {
  /** It is this one – a view that counts fewer doesn't have it yet. */
  strokes: number;
  by: string;
  color: number;
  ink: number[];
};

export type KoAction =
  /** On the lobby's card: over whatever is there. */
  | { type: "paint"; ink: number[] }
  | { type: "rounds"; rounds: number }
  | { type: "time"; seconds: number }
  | { type: "difficulty"; difficulty: Difficulty }
  /** Starts the countdown to the first round … */
  | { type: "start" }
  /** … and calls it off. */
  | { type: "stop" }
  /** No clock from the end of this round on – and on with it. */
  | { type: "pause"; on: boolean }
  | { type: "level"; level: Level }
  | { type: "swap" }
  /** Still thinking, but there. */
  | { type: "here" }
  /** The drawing so far – and the card, which turns only while drawing. */
  | { type: "ink"; ink: number[]; angle: number }
  | { type: "done"; ink: number[]; angle: number }
  | { type: "undone" }
  /** The host moves on without those still at it. */
  | { type: "go" }
  /** By its place on the table. */
  | { type: "strike"; id: number }
  | { type: "next" }
  | { type: "suggest"; word: string }
  /** Null takes one's vote back. */
  | { type: "vote"; id: number | null }
  | { type: "again" };
