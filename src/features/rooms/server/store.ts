import { randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { type GameSlug, isGame } from "@/features/games/list";
import type { Locale } from "@/i18n/config";
import { makeCode } from "../code";
import { cleanName, type Member, type RoomView } from "../protocol";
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

type Send = (event: "room" | "gone", data: unknown) => void;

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
  locale: Locale;
  host: string;
  seats: Map<string, Seat>;
  state: unknown;
  createdAt: number;
  /** When the last connection closed; null while someone is there. */
  emptySince: number | null;
  /** Actions run one after the other. */
  queue: Promise<unknown>;
  hostTimer?: ReturnType<typeof setTimeout>;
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
  [...room.seats.values()].map(({ id, name, color, online }) => ({
    id,
    name,
    color,
    online,
  }));

const tableOf = (room: Room): Table => ({
  locale: room.locale,
  members: membersOf(room),
});

export const viewOf = (room: Room, me: string): RoomView => {
  const table = tableOf(room);
  return {
    code: room.code,
    game: room.game,
    locale: room.locale,
    you: me,
    host: room.host,
    members: [...table.members],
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

/** Hands the room to someone who is there. */
const passHost = (room: Room) => {
  const next =
    [...room.seats.values()].find(
      (seat) => seat.online && seat.id !== room.host
    ) ?? (room.seats.has(room.host) ? null : [...room.seats.values()][0]);
  if (next) room.host = next.id;
};

export const findRoom = (code: string) => {
  sweep();
  return rooms.get(code) ?? null;
};

export const createRoom = (
  game: unknown,
  locale: Locale,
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
    locale,
    host: "",
    seats: new Map(),
    state: rules[game].create(),
    createdAt: Date.now(),
    emptySince: Date.now(),
    queue: Promise.resolve(),
  };
  rooms.set(code, room);
  return room;
};

export const isFull = (room: Room) => room.seats.size >= room.rules.maxMembers;

/** Two Annas are “Anna” and “Anna 2”. */
const freeName = (room: Room, name: string) => {
  const taken = new Set(
    [...room.seats.values()].map((seat) => seat.name.toLowerCase())
  );
  let free = name;
  for (let n = 2; taken.has(free.toLowerCase()); n++) free = `${name} ${n}`;
  return free;
};

/** Sits someone down; the first is the host. */
export const join = (room: Room, asked: unknown): Seat => {
  const name = cleanName(asked);
  if (!name) throw new RoomError("name");
  if (isFull(room)) throw new RoomError("full", 409);
  const colors = new Set([...room.seats.values()].map((seat) => seat.color));
  let color = 0;
  while (colors.has(color)) color++;
  const seat: Seat = {
    id: randomBytes(6).toString("hex"),
    secret: randomBytes(24).toString("base64url"),
    name: freeName(room, name),
    color,
    online: true,
    sends: new Set(),
  };
  room.seats.set(seat.id, seat);
  if (!room.host) room.host = seat.id;
  room.emptySince = null;
  // Never opened its connection: not there after all.
  settle(room, seat);
  broadcast(room);
  return seat;
};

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

/** Without a connection for a moment: offline, and maybe no longer host. */
const settle = (room: Room, seat: Seat) => {
  clearTimeout(seat.timer);
  seat.timer = later(() => {
    if (seat.sends.size || !room.seats.has(seat.id)) return;
    seat.online = false;
    if ([...room.seats.values()].every((other) => !other.online)) {
      room.emptySince = Date.now();
    }
    if (room.host === seat.id) {
      clearTimeout(room.hostTimer);
      room.hostTimer = later(() => {
        if (room.seats.get(room.host)?.online) return;
        passHost(room);
        broadcast(room);
      }, HOST_MS);
    }
    broadcast(room);
  }, GRACE_MS);
};

/** A browser listens – until what this returns is called. */
export const listen = (room: Room, seat: Seat, send: Send) => {
  seat.sends.add(send);
  clearTimeout(seat.timer);
  room.emptySince = null;
  const back = !seat.online;
  seat.online = true;
  // Everyone was gone and the host still is: whoever came back takes over.
  if (!room.seats.get(room.host)?.online) {
    clearTimeout(room.hostTimer);
    room.hostTimer = later(() => {
      if (room.seats.get(room.host)?.online) return;
      passHost(room);
      broadcast(room);
    }, HOST_MS);
  }
  if (back) broadcast(room);
  else send("room", viewOf(room, seat.id));
  return () => {
    seat.sends.delete(send);
    if (!seat.sends.size) settle(room, seat);
  };
};

const drop = (room: Room, seat: Seat) => {
  clearTimeout(seat.timer);
  room.seats.delete(seat.id);
  for (const send of seat.sends) send("gone", {});
  if (!room.seats.size) {
    close(room);
    return;
  }
  if (room.host === seat.id) passHost(room);
  room.rules.left?.(room.state, seat.id, tableOf(room));
  broadcast(room);
};

export const leave = (room: Room, seat: Seat) =>
  inTurn(room, () => drop(room, seat));

/** The host sends someone out. */
export const remove = (room: Room, seat: Seat, id: unknown) =>
  inTurn(room, () => {
    if (room.host !== seat.id) throw new RoomError("host", 403);
    const other = room.seats.get(String(id));
    if (other && other !== seat) drop(room, other);
  });

/** Someone acts in the game. */
export const play = (room: Room, seat: Seat, action: unknown) =>
  inTurn(room, async () => {
    if (!action || typeof action !== "object") throw new RoomError("unknown");
    const result = await room.rules.act(
      room.state,
      action as Record<string, unknown>,
      { ...tableOf(room), me: seat.id, host: room.host === seat.id }
    );
    if (result !== "quiet") broadcast(room);
  });
