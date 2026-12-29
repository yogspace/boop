import type { GameSlug } from "@/features/games/list";
import type { Locale } from "@/i18n/config";

/** What a room and its members' browsers tell each other. Client-safe. */

export type Member = {
  id: string;
  /** Empty for someone who came with a link and hasn't said it yet (isIn). */
  name: string;
  /** Which marker is theirs (colors.ts) – no two in a team have the same. */
  color: number;
  /** Which face (avatars.tsx). */
  avatar: number;
  /** What they read – the game speaks to each in theirs. */
  locale: Locale;
  online: boolean;
};

/**
 * With a name one is in. Without, one only has a seat and sees the room: the
 * others know someone is coming, the game doesn't count them.
 */
export const isIn = ({ name }: Pick<Member, "name">) => name !== "";

/** A room as one of its members sees it; `state` is the game's view. */
export type RoomView<State = unknown> = {
  code: string;
  game: GameSlug;
  you: string;
  host: string;
  members: Member[];
  /** Name, face and color can be changed right now – the game says when. */
  loose: boolean;
  /** The team can chat right now – the game says when. */
  chats: boolean;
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
  /** Came with a link: a seat, for now without a name … */
  | ({ do: "knock"; locale: Locale } & Partial<Looks>)
  /** … and the name for it – or both at once, with a code typed in. */
  | ({ do: "join"; locale: Locale } & Partial<Looks>)
  /** Changes one's own name, face or color. */
  | ({ do: "look" } & Partial<Looks>)
  | { do: "leave" }
  | { do: "remove"; id: string }
  /** Where one points, for the others to see. */
  | { do: "point"; point: Point | null }
  /** A line for the chat. */
  | { do: "say"; text: string }
  | { do: "play"; action: unknown };

/**
 * Where someone points: on which thing of the page, and where on it (0 to 1).
 * `down`: pressed, so it draws. Shown to the others at once and kept nowhere.
 */
export type Point = { at: string; x: number; y: number; down?: true };

/** A point as a browser sent it. Null for none, or for anything else. */
export const readPoint = (value: unknown): Point | null => {
  if (!value || typeof value !== "object") return null;
  const { at, x, y, down } = value as Record<string, unknown>;
  if (typeof at !== "string" || !/^[\w-]{1,40}$/.test(at)) return null;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  const part = (n: unknown) =>
    Math.round(Math.max(0, Math.min(1, n as number)) * 1000) / 1000;
  return { at, x: part(x), y: part(y), ...(down === true && { down }) };
};

/**
 * A line of the team's chat, counted up by `n`. With what they looked like
 * then: they may have left since.
 */
export type Line = Pick<Member, "id" | "name" | "avatar" | "color"> & {
  n: number;
  text: string;
};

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

export const LINE_LENGTH = 200;

/** One line, without what is not to be seen – but with every emoji whole. */
export const cleanLine = (value: unknown) =>
  typeof value === "string"
    ? [
        ...value
          .replace(
            /[\p{Cc}\p{Cs}\p{Co}\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu,
            " "
          )
          .replace(/\s+/g, " ")
          .trim(),
      ]
        .slice(0, LINE_LENGTH)
        .join("")
    : "";
