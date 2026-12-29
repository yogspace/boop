import { randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { type GameSlug, isGame } from "@/features/games/list";
import type { Locale } from "@/i18n/config";
import { AVATARS, isAvatar } from "../avatars";
import { makeCode } from "../code";
import { isColor, MARKERS } from "../colors";
import {
  cleanLine,
  cleanName,
  isIn,
  type Line,
  type Looks,
  type Member,
  type RoomView,
  readPoint,
} from "../protocol";
import { type Game, RoomError, type Table } from "./game";

/**
 * The rooms: teams with a code, playing one game. For every game of the hub
 * alike – the rules come from outside (`Game`).
 *
 * All of it lives in this process's memory and nowhere else – no database,
 * no CMS, no accounts. A room goes when nobody has been in it for a while,
 * and with every restart. (Several server processes would need a shared
 * store; Boop runs as one.)
 */

const MAX_ROOMS = 500;
/** An empty room waits this long for someone to come back. */
const EMPTY_MS = 60 * 60 * 1000;
/** No room gets older than this. */
const MAX_AGE_MS = 24 * 60 * 60 * 1000;
/** A reload or a short tunnel isn't “offline”. */
const GRACE_MS = 4000;
/** After this long without its host, a room gets another. */
const HOST_MS = 30_000;
/** So much of the chat is kept, for a reload and for who comes later. */
const CHAT_LINES = 50;

type Send = (
  event: "room" | "gone" | "point" | "pass" | "chat",
  data: unknown
) => void;

type Seat = Omit<Member, "online"> & {
  secret: string;
  online: boolean;
  /** Its open connections – several tabs are one member. */
  sends: Set<Send>;
  timer?: ReturnType<typeof setTimeout>;
};

export type Room = {
  code: string;
  game: GameSlug;
  rules: Game;
  host: string;
  seats: Map<string, Seat>;
  state: unknown;
  chat: Line[];
  /** How many lines there have been. */
  said: number;
  createdAt: number;
  /** When the last connection closed; null while someone is there. */
  emptySince: number | null;
  /** Actions run one after the other. */
  queue: Promise<unknown>;
  hostTimer?: ReturnType<typeof setTimeout>;
  /** The game's countdown (`Game.alarm`). */
  alarm?: ReturnType<typeof setTimeout>;
};

// On `globalThis`: Next may load this module once per route, and again on
// every change in development – the rooms must be the same ones.
const shared = globalThis as { boopRooms?: Map<string, Room> };
shared.boopRooms ??= new Map<string, Room>();
const rooms = shared.boopRooms;

const random = () => randomInt(2 ** 32) / 2 ** 32;

const later = (run: () => void, ms: number) => {
  const timer = setTimeout(run, ms);
  timer.unref?.();
  return timer;
};

const close = (room: Room) => {
  clearTimeout(room.hostTimer);
  clearTimeout(room.alarm);
  for (const seat of room.seats.values()) {
    clearTimeout(seat.timer);
    for (const send of seat.sends) send("gone", {});
  }
  rooms.delete(room.code);
};

const sweep = (now = Date.now()) => {
  for (const room of rooms.values()) {
    const empty = room.emptySince !== null && now - room.emptySince > EMPTY_MS;
    if (empty || now - room.createdAt > MAX_AGE_MS) close(room);
  }
};

const membersOf = (room: Room): Member[] =>
  [...room.seats.values()].map(
    ({ id, name, color, avatar, locale, online }) => ({
      id,
      name,
      color,
      avatar,
      locale,
      online,
    })
  );

/** What the game knows of the room – only who is in. */
const tableOf = (room: Room, asleep?: Set<string>): Table => ({
  members: membersOf(room).filter(isIn),
  dismiss: (id) => asleep?.add(id),
});

export const viewOf = (room: Room, me: string): RoomView => {
  // Whoever is still at the door sees it, too.
  const table = { ...tableOf(room), members: membersOf(room) };
  return {
    code: room.code,
    game: room.game,
    you: me,
    host: room.host,
    members: [...table.members],
    loose: room.rules.loose(room.state),
    chats: room.rules.chats(room.state),
    state: room.rules.view(room.state, me, table),
  };
};

const broadcast = (room: Room) => {
  for (const seat of room.seats.values()) {
    if (!seat.sends.size) continue;
    const view = viewOf(room, seat.id);
    for (const send of seat.sends) send("room", view);
  }
};

/** One after the other – a double click can't start two rounds. */
const inTurn = <T>(room: Room, run: () => T | Promise<T>): Promise<T> => {
  const result = room.queue.then(run);
  room.queue = result.catch(() => undefined);
  return result;
};

/** Winds up the game's countdown anew – after everything that changes it. */
const windUp = (room: Room) => {
  clearTimeout(room.alarm);
  const due = room.rules.alarm?.(room.state) ?? null;
  if (due === null) return;
  room.alarm = later(
    () => {
      inTurn(room, async () => {
        // Stopped or gone while it waited in line.
        const now = room.rules.alarm?.(room.state) ?? null;
        if (rooms.get(room.code) !== room || now === null) return;
        if (now > Date.now()) {
          windUp(room);
          return;
        }
        const asleep = new Set<string>();
        await room.rules.ring?.(room.state, tableOf(room, asleep));
        await dismiss(room, asleep);
        windUp(room);
        broadcast(room);
      }).catch((error) => console.error("[rooms] countdown:", error));
    },
    Math.max(0, due - Date.now())
  );
};

/** Hands the room to someone who is in and there. */
const passHost = (room: Room) => {
  const stays = room.seats.has(room.host);
  const others = [...room.seats.values()].filter(
    (seat) => isIn(seat) && seat.id !== room.host
  );
  const next = others.find((seat) => seat.online) ?? (stays ? null : others[0]);
  if (next) room.host = next.id;
  // Nobody is in: whoever is next gets it.
  else if (!stays) room.host = "";
};

/** Without its host for a while, the room gets another. */
const mindHost = (room: Room) => {
  if (room.seats.get(room.host)?.online) return;
  clearTimeout(room.hostTimer);
  room.hostTimer = later(() => {
    if (room.seats.get(room.host)?.online) return;
    passHost(room);
    broadcast(room);
  }, HOST_MS);
};

export const findRoom = (code: string) => {
  sweep();
  return rooms.get(code) ?? null;
};

export const createRoom = (
  game: unknown,
  rules: Record<GameSlug, Game>
): Room => {
  sweep();
  if (!isGame(game)) throw new RoomError("unknown");
  if (rooms.size >= MAX_ROOMS) throw new RoomError("busy", 503);
  let code = makeCode(random);
  while (rooms.has(code)) code = makeCode(random);
  const room: Room = {
    code,
    game,
    rules: rules[game],
    host: "",
    seats: new Map(),
    state: rules[game].create(),
    chat: [],
    said: 0,
    createdAt: Date.now(),
    emptySince: Date.now(),
    queue: Promise.resolve(),
  };
  rooms.set(code, room);
  return room;
};

export const isFull = (room: Room) => room.seats.size >= room.rules.maxMembers;

/** Two Annas are “Anna” and “Anna 2”. */
const freeName = (room: Room, name: string, self?: Seat) => {
  const taken = new Set(
    [...room.seats.values()]
      .filter((seat) => seat !== self)
      .map((seat) => seat.name.toLowerCase())
  );
  let free = name;
  for (let n = 2; taken.has(free.toLowerCase()); n++) free = `${name} ${n}`;
  return free;
};

const hasColor = (room: Room, color: number, self?: Seat) =>
  [...room.seats.values()].some(
    (seat) => seat !== self && seat.color === color
  );

/** What someone asks to look like – from a browser, unchecked. */
type Asked = Partial<Record<keyof Looks, unknown>>;

/**
 * A seat, without a name yet. With the face and color they had last, if the
 * color is still free.
 */
const sit = (room: Room, asked: Asked, locale: Locale): Seat => {
  if (isFull(room)) throw new RoomError("full", 409);
  const color =
    isColor(asked.color) && !hasColor(room, asked.color)
      ? asked.color
      : MARKERS.findIndex((_, i) => !hasColor(room, i));
  const seat: Seat = {
    id: randomBytes(6).toString("hex"),
    secret: randomBytes(24).toString("base64url"),
    name: "",
    color,
    avatar: isAvatar(asked.avatar) ? asked.avatar : randomInt(AVATARS),
    locale,
    online: true,
    sends: new Set(),
  };
  room.seats.set(seat.id, seat);
  room.emptySince = null;
  return seat;
};

/** Someone came with a link; their name is still missing. */
export const knock = (room: Room, asked: Asked, locale: Locale): Seat => {
  const seat = sit(room, asked, locale);
  // Never opened its connection: not there after all.
  settle(room, seat);
  broadcast(room);
  return seat;
};

/** Someone is in, by their name; the first is the host. */
export const join = (
  room: Room,
  asked: Asked,
  locale: Locale,
  /** The seat they have already. */
  own?: Seat | null
): Seat => {
  const name = cleanName(asked.name);
  if (!name) throw new RoomError("name");
  const seat = own ?? sit(room, asked, locale);
  seat.name = freeName(room, name, seat);
  if (!room.host) room.host = seat.id;
  settle(room, seat);
  mindHost(room);
  broadcast(room);
  return seat;
};

/** Another name, face or color – while the game lets them. */
export const look = (room: Room, seat: Seat, asked: Asked) =>
  inTurn(room, () => {
    if (!room.rules.loose(room.state)) throw new RoomError("late", 409);
    const { name, avatar, color } = asked;
    if (color !== undefined) {
      if (!isColor(color)) throw new RoomError("unknown");
      if (hasColor(room, color, seat)) throw new RoomError("color", 409);
    }
    if (avatar !== undefined && !isAvatar(avatar)) {
      throw new RoomError("unknown");
    }
    if (name !== undefined) {
      const clean = cleanName(name);
      if (!clean) throw new RoomError("name");
      seat.name = freeName(room, clean, seat);
    }
    if (color !== undefined) seat.color = color;
    if (avatar !== undefined) seat.avatar = avatar;
    broadcast(room);
  });

/** Whose cookie this is – `id.secret`. */
export const seatOf = (room: Room, cookie: string | undefined) => {
  const [id, secret] = (cookie ?? "").split(".");
  const seat = room.seats.get(id);
  if (!seat || !secret) return null;
  const given = Buffer.from(secret);
  const own = Buffer.from(seat.secret);
  return given.length === own.length && timingSafeEqual(given, own)
    ? seat
    : null;
};

/**
 * Without a connection for a moment: offline, and maybe no longer host. Who
 * never said their name is gone altogether.
 */
const settle = (room: Room, seat: Seat) => {
  clearTimeout(seat.timer);
  seat.timer = later(() => {
    const away = () => !seat.sends.size && room.seats.has(seat.id);
    if (!away()) return;
    if (!isIn(seat)) {
      inTurn(room, async () => {
        // Back, or in after all, while this waited in line.
        if (!away() || isIn(seat)) return;
        await unseat(room, seat, "out");
        windUp(room);
        broadcast(room);
      }).catch((error) => console.error("[rooms] guest:", error));
      return;
    }
    seat.online = false;
    if ([...room.seats.values()].every((other) => !other.online)) {
      room.emptySince = Date.now();
    }
    if (room.host === seat.id) mindHost(room);
    broadcast(room);
  }, GRACE_MS);
};

/**
 * A browser listens – until what this returns is called. In its language:
 * switching it on the page is a new connection.
 */
export const listen = (room: Room, seat: Seat, locale: Locale, send: Send) => {
  seat.locale = locale;
  seat.sends.add(send);
  clearTimeout(seat.timer);
  room.emptySince = null;
  const back = !seat.online;
  seat.online = true;
  // Everyone was gone and the host still is: whoever came back takes over.
  mindHost(room);
  if (back) broadcast(room);
  else send("room", viewOf(room, seat.id));
  // Also when there is none: from here on, lines are new.
  send("chat", room.chat);
  return () => {
    seat.sends.delete(send);
    if (!seat.sends.size) settle(room, seat);
  };
};

/** Takes someone's seat away. Why, their browser hears (`rooms.errors`). */
const unseat = async (room: Room, seat: Seat, reason: "out" | "asleep") => {
  clearTimeout(seat.timer);
  room.seats.delete(seat.id);
  // Only here: who has read it already still does.
  room.chat = room.chat.filter(({ id }) => id !== seat.id);
  for (const send of seat.sends) send("gone", { reason });
  if (room.host === seat.id) passHost(room);
  if ([...room.seats.values()].every((other) => !other.online)) {
    room.emptySince ??= Date.now();
  }
  await room.rules.left?.(room.state, seat.id, tableOf(room));
};

/**
 * Sends out who did nothing. Even if that is everyone, the room stays for a
 * while: they may come back with the code.
 */
const dismiss = async (room: Room, asleep: Set<string>) => {
  for (const id of asleep) {
    const seat = room.seats.get(id);
    if (seat) await unseat(room, seat, "asleep");
  }
};

const drop = async (room: Room, seat: Seat) => {
  await unseat(room, seat, "out");
  if (!room.seats.size) {
    close(room);
    return;
  }
  windUp(room);
  broadcast(room);
};

export const leave = (room: Room, seat: Seat) =>
  inTurn(room, () => drop(room, seat));

/** The host sends someone out. */
export const remove = (room: Room, seat: Seat, id: unknown) =>
  inTurn(room, async () => {
    if (room.host !== seat.id) throw new RoomError("host", 403);
    const other = room.seats.get(String(id));
    if (other && other !== seat) await drop(room, other);
  });

/** Someone points at something: passed on to the others, and forgotten. */
export const point = (room: Room, seat: Seat, value: unknown) => {
  const data = { id: seat.id, point: readPoint(value) };
  for (const other of room.seats.values()) {
    if (other === seat) continue;
    for (const send of other.sends) send("point", data);
  }
};

/** Someone writes to the team – while the game lets them. */
export const say = (room: Room, seat: Seat, value: unknown) => {
  if (!room.rules.chats(room.state)) throw new RoomError("late", 409);
  const text = cleanLine(value);
  if (!text) throw new RoomError("unknown");
  const { id, name, avatar, color } = seat;
  const line: Line = { n: ++room.said, id, name, avatar, color, text };
  room.chat = [...room.chat, line].slice(-CHAT_LINES);
  for (const { sends } of room.seats.values()) {
    for (const send of sends) send("chat", [line]);
  }
};

/** Someone acts in the game. */
export const play = (room: Room, seat: Seat, action: unknown) =>
  inTurn(room, async () => {
    if (!action || typeof action !== "object") throw new RoomError("unknown");
    const asleep = new Set<string>();
    const result = await room.rules.act(
      room.state,
      action as Record<string, unknown>,
      { ...tableOf(room, asleep), me: seat.id, host: room.host === seat.id }
    );
    if (result === "quiet") return;
    if (result) {
      for (const { sends } of room.seats.values()) {
        for (const send of sends) send("pass", result.pass);
      }
      return;
    }
    await dismiss(room, asleep);
    windUp(room);
    broadcast(room);
  });
