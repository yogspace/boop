import type { GameSlug } from "@/features/games/list";
import type { Locale } from "@/i18n/config";

/** What a room and its members' browsers tell each other. Client-safe. */

export type Member = {
  id: string;
  name: string;
  /** Which marker is theirs (colors.ts) – no two in a team have the same. */
  color: number;
  /** Which face (avatars.tsx). */
  avatar: number;
  /** What they read – the game speaks to each in theirs. */
  locale: Locale;
  online: boolean;
};

/** A room as one of its members sees it; `state` is the game's view. */
export type RoomView<State = unknown> = {
  code: string;
  game: GameSlug;
  you: string;
  host: string;
  members: Member[];
  /** Name, face and color can be changed right now – the game says when. */
  loose: boolean;
  state: State;
};

/** How someone shows up – what they pick themselves. */
export type Looks = Pick<Member, "name" | "avatar" | "color">;

/** GET /next/rooms/:code – before joining, or after a reload. */
export type RoomInfo = {
  game: GameSlug;
  full: boolean;
  /** Set when this browser is in already. */
  view: RoomView | null;
};

/** POST /next/rooms/:code. */
export type RoomRequest =
  | ({ do: "join"; locale: Locale } & Partial<Looks>)
  /** Changes one's own name, face or color. */
  | ({ do: "look" } & Partial<Looks>)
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
