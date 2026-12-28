import type { Difficulty } from "@/features/words/word";
import type { Level } from "./card";

/** What Kritzel-Omen's rules and pages tell each other. Client-safe. */

export const ROUNDS = { min: 3, max: 10, usual: 4 } as const;
/** The time to draw, in seconds. */
export const DRAW_TIME = { min: 20, max: 120, step: 10, usual: 90 } as const;
export const PLAYERS = { min: 2, max: 8 } as const;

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
  /** The game is over; everyone may suggest a new word … */
  | "suggest"
  /** … and votes for one. */
  | "vote"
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
  /** Which words are drawn, in this round or – between two – the next. */
  difficulty: Difficulty;
  /** Mistakes per round played. */
  mistakes: number[];
  /** The team wins with fewer mistakes than this. */
  limit: number;
  /** Your own card – it stays from round to round, unless you change it
   * between two. */
  card: { seed: number; level: Level };
  /** In this round (not: joined in the middle of it). */
  playing: boolean;
  word: string | null;
  ink: number[];
  /** Who is in the round, and who is done. */
  players: (Player & { done: boolean })[];
  drawings: Drawing[];
  table: TableWord[];
  /** All drawings of the game, only once it is over. */
  gallery: (Drawing & { word: string; round: number })[];
  /** Whose turn it is; `open`: they are away, anyone may. */
  turn: { id: string; open: boolean } | null;
  /** Who has handed in a word (or passed), or voted. */
  settled: string[];
  suggestions: { id: number; word: string; mine: boolean; votes?: number }[];
  vote: number | null;
  winner: { word: string; votes: number; outcome: Outcome } | null;
};

export type KoAction =
  | { type: "rounds"; rounds: number }
  | { type: "time"; seconds: number }
  /** Before any round, not only the first. */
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
  | { type: "ink"; ink: number[] }
  | { type: "done"; ink: number[] }
  | { type: "undone" }
  /** The host moves on without those still at it. */
  | { type: "go" }
  /** By its place on the table. */
  | { type: "strike"; id: number }
  | { type: "next" }
  | { type: "suggest"; word: string | null }
  | { type: "vote"; id: number }
  | { type: "again" };
