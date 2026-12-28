import type { GameSlug } from "@/features/games/list";
import type { Locale } from "@/i18n/config";
import type { Member } from "../protocol";

/**
 * A game's rules, as a room runs them. The room knows the people, the host
 * and the connections; the game keeps a state of its own, changes it when
 * someone acts and says what each member may see of it.
 */
export type Table = {
  locale: Locale;
  members: readonly Member[];
};

export type Turn = Table & {
  /** Who acts. */
  me: string;
  host: boolean;
};

export type Game<State = unknown> = {
  slug: GameSlug;
  maxMembers: number;
  create: () => State;
  /**
   * Someone did something – `action` comes from a browser, unchecked.
   * Changes the state in place or throws a `RoomError`. One at a time per
   * room, also while it waits for something. “quiet”: nobody else needs to
   * hear of it.
   */
  act: (
    state: State,
    action: Record<string, unknown>,
    turn: Turn
  ) => Promise<"quiet" | undefined> | "quiet" | undefined;
  /** What `me` gets to see. Never more: it is sent to their browser. */
  view: (state: State, me: string, table: Table) => unknown;
  /** Someone left for good (`members` without them). */
  left?: (state: State, id: string, table: Table) => void;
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
