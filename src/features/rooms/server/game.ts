import type { GameSlug } from "@/features/games/list";
import type { Member } from "../protocol";

/**
 * A game's rules, as a room runs them. The room knows the people, the host
 * and the connections; the game keeps a state of its own, changes it when
 * someone acts and says what each member may see of it.
 */
export type Table = {
  members: readonly Member[];
  /**
   * Sends someone out who has been asleep – once the move is through, and
   * `left` is called as if they had gone themselves. They may come back.
   */
  dismiss: (id: string) => void;
};

export type Turn = Table & {
  /** Who acts. */
  me: string;
  host: boolean;
};

/**
 * What a move means for the others: they get their view anew – unless it is
 * “quiet”, nobody needs to hear of it, or only `pass` goes to everyone as it
 * is: something small that happens many times a second.
 */
export type Told = "quiet" | { pass: unknown } | undefined;

export type Game<State = unknown> = {
  slug: GameSlug;
  maxMembers: number;
  create: () => State;
  /**
   * Someone did something – `action` comes from a browser, unchecked.
   * Changes the state in place or throws a `RoomError`. One at a time per
   * room, also while it waits for something.
   */
  act: (
    state: State,
    action: Record<string, unknown>,
    turn: Turn
  ) => Promise<Told> | Told;
  /** What `me` gets to see. Never more: it is sent to their browser. */
  view: (state: State, me: string, table: Table) => unknown;
  /**
   * Whether people may change their name, face and color right now – not
   * while a round is on.
   */
  loose: (state: State) => boolean;
  /**
   * Whether the team can chat right now – not while a word could give
   * something away.
   */
  chats: (state: State) => boolean;
  /**
   * For a countdown: when `ring` is due (as Date.now()), or null. Asked
   * after every change.
   */
  alarm?: (state: State) => number | null;
  ring?: (state: State, table: Table) => Promise<void> | void;
  /** Someone left for good (`members` without them). */
  left?: (state: State, id: string, table: Table) => Promise<void> | void;
};

/** Refused – `reason` is a key of `rooms.errors` in the dictionary. */
export class RoomError extends Error {
  constructor(
    readonly reason: string,
    readonly status = 400
  ) {
    super(reason);
  }
}
