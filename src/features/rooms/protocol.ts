import type { GameSlug } from "@/features/games/list";
import type { Locale } from "@/i18n/config";

/** What a room and its members' browsers tell each other. Client-safe. */

export type Member = {
  id: string;
  name: string;
  /** Which marker is theirs (features/rooms/colors.ts). */
  color: number;
  online: boolean;
};

/** A room as one of its members sees it; `state` is the game's view. */
export type RoomView<State = unknown> = {
  code: string;
  game: GameSlug;
  /** The team's language – the words are in it, whatever each one reads. */
  locale: Locale;
  you: string;
  host: string;
  members: Member[];
  state: State;
};

/** GET /next/rooms/:code – before joining, or after a reload. */
export type RoomInfo = {
  game: GameSlug;
  full: boolean;
  /** Set when this browser is in already. */
  view: RoomView | null;
};

/** POST /next/rooms/:code. */
export type RoomRequest =
  | { do: "join"; name: string }
  | { do: "leave" }
  | { do: "remove"; id: string }
  | { do: "play"; action: unknown };

/** What went wrong – the words for it: `rooms.errors` in the dictionary. */
export type Trouble = { error: string };

export const NAME_LENGTH = 16;

/** One line, no odd characters, short. */
export const cleanName = (value: unknown) =>
  typeof value === "string"
    ? value
        .replace(/[\p{C}<>]/gu, "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, NAME_LENGTH)
        .trim()
    : "";
