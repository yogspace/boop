import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanCode, isCode, makeCode } from "@/features/rooms/code";
import { readLooks } from "@/features/rooms/me";
import {
  cleanLine,
  cleanName,
  LINE_LENGTH,
  readPoint,
} from "@/features/rooms/protocol";
import { type Game, RoomError } from "@/features/rooms/server/game";
import {
  createRoom,
  findRoom,
  join,
  knock,
  leave,
  listen,
  look,
  play,
  point,
  type Room,
  remove,
  say,
  seatOf,
  viewOf,
} from "@/features/rooms/server/store";

/** When the game's countdown is up. */
let due = 0;

/** Who the game was told of, at its last move. */
let known: string[] = [];

/** The smallest game: a number everyone may count up. */
const counting: Game<{ n: number }> = {
  slug: "ko",
  maxMembers: 3,
  create: () => ({ n: 0 }),
  // Loose until the count begins; at 5 it counts on by itself, a second later.
  loose: ({ n }) => n === 0,
  // Nobody chats at 3.
  chats: ({ n }) => n !== 3,
  alarm: ({ n }) => (n === 5 ? due : null),
  ring: (state, { members, dismiss }) => {
    state.n = 100;
    for (const { id, name } of members) if (name === "Schlafmütze") dismiss(id);
  },
  act: async (state, action, { members }) => {
    known = members.map(({ name }) => name);
    if (action.type === "wave") return { pass: "hello" };
    if (action.type !== "up") throw new RoomError("unknown");
    const { n } = state;
    await Promise.resolve();
    state.n = n + 1;
    return undefined;
  },
  view: (state) => state.n,
};
const RULES = { ko: counting as Game };

const open = (...names: string[]) => {
  const room = createRoom("ko", RULES);
  return { room, seats: names.map((name) => join(room, { name }, "de")) };
};
const watch = (room: Room, seat: ReturnType<typeof join>) => {
  const send = vi.fn();
  return { send, stop: listen(room, seat, "de", send) };
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
});

describe("a code", () => {
  it("is read however it is typed", () => {
    const code = makeCode(Math.random);
    expect(isCode(code)).toBe(true);
    expect(cleanCode(` ${code.toLowerCase().split("").join("-")} `)).toBe(code);
    expect(isCode("ABCDE")).toBe(false);
    expect(cleanCode(undefined)).toBe("");
  });
});

describe("a name", () => {
  it("is one short line", () => {
    expect(cleanName("  An\nna\u200b  B ")).toBe("Anna B");
    expect(cleanName("x".repeat(40))).toHaveLength(16);
    expect(cleanName("   ")).toBe("");
    expect(cleanName({})).toBe("");
  });
});

describe("a line of the chat", () => {
  it("is one short line, with hearts and whole emojis", () => {
    expect(cleanLine("  Haha\n <3\u202e  👨‍👩‍👧 ")).toBe("Haha <3 👨‍👩‍👧");
    expect([...cleanLine("🦆".repeat(LINE_LENGTH + 9))]).toHaveLength(
      LINE_LENGTH
    );
    expect(cleanLine(" \n ")).toBe("");
    expect(cleanLine({ text: "x" })).toBe("");
  });
});

describe("the cookie with one's looks", () => {
  it("gives back what is fine, and nothing else", () => {
    const cookie = (value: unknown) =>
      `a=b; boop-me=${encodeURIComponent(JSON.stringify(value))}; c=d`;
    const looks = { name: "Anna", avatar: 2, color: 4 };
    expect(readLooks(cookie(looks))).toEqual(looks);
    expect(readLooks(cookie({ name: 7, avatar: 99, color: 1 }))).toEqual({
      color: 1,
    });
    expect(readLooks(cookie(null))).toEqual({});
    expect(readLooks("boop-me=%7Bnope")).toEqual({});
    expect(readLooks("")).toEqual({});
  });
});

describe("a room", () => {
  it("seats people with names and colors of their own, the first as host", () => {
    const { room, seats } = open("Anna", "anna");
    const view = viewOf(room, seats[1].id);
    expect(view.members.map((m) => m.name)).toEqual(["Anna", "anna 2"]);
    expect(new Set(view.members.map((m) => m.color)).size).toBe(2);
    expect(view.host).toBe(seats[0].id);
    expect(() => join(room, { name: " " }, "de")).toThrow("name");
    join(room, { name: "C" }, "de");
    expect(() => join(room, { name: "D" }, "de")).toThrow("full");
  });

  it("knows its people by their secret only, and never tells it", () => {
    const { room, seats } = open("Anna", "Ben");
    const [anna, ben] = seats;
    expect(seatOf(room, `${anna.id}.${anna.secret}`)).toBe(anna);
    expect(seatOf(room, `${anna.id}.${ben.secret}`)).toBeNull();
    expect(seatOf(room, anna.id)).toBeNull();
    expect(seatOf(room, undefined)).toBeNull();
    expect(JSON.stringify(viewOf(room, ben.id))).not.toContain(anna.secret);
  });

  it("tells everyone what happens, one move after the other", async () => {
    const { room, seats } = open("Anna", "Ben");
    const { send } = watch(room, seats[1]);
    await Promise.all(
      [1, 2, 3].map(() => play(room, seats[0], { type: "up" }))
    );
    expect(send).toHaveBeenLastCalledWith(
      "room",
      expect.objectContaining({ state: 3 })
    );
    await expect(play(room, seats[0], { type: "?" })).rejects.toThrow();
    await play(room, seats[0], { type: "up" });
    expect(viewOf(room, seats[0].id).state).toBe(4);
  });

  it("passes on what is small to everyone, without a new view", async () => {
    const { room, seats } = open("Anna", "Ben");
    const sends = seats.map((seat) => watch(room, seat).send);
    for (const send of sends) send.mockClear();
    await play(room, seats[0], { type: "wave" });
    for (const send of sends) {
      expect(send.mock.calls).toEqual([["pass", "hello"]]);
    }
  });

  it("lets people change their looks – no color twice, not while it is on", async () => {
    const { room, seats } = open("Anna", "Ben");
    const [anna, ben] = seats;
    const me = () => viewOf(room, ben.id).members[1];
    await look(room, ben, { name: "Benno", avatar: 3, color: 9 });
    expect(me()).toMatchObject({ name: "Benno", avatar: 3, color: 9 });
    await look(room, ben, { name: "ANNA" });
    expect(me().name).toBe("ANNA 2");
    await expect(look(room, anna, { color: 9 })).rejects.toThrow("color");
    await expect(look(room, anna, { color: 99 })).rejects.toThrow("unknown");
    await expect(look(room, anna, { avatar: -1 })).rejects.toThrow("unknown");
    // The color someone brings along is taken – they get another.
    const cem = join(room, { name: "Cem", color: 9, avatar: 5 }, "de");
    expect(cem.avatar).toBe(5);
    expect([anna.color, 9]).not.toContain(cem.color);
    await play(room, anna, { type: "up" });
    expect(viewOf(room, ben.id).loose).toBe(false);
    await expect(look(room, ben, { avatar: 1 })).rejects.toThrow("late");
  });

  it("rings when a countdown is up – unless it was called off", async () => {
    const { room, seats } = open("Anna");
    const up = async (times: number) => {
      for (let i = 0; i < times; i++)
        await play(room, seats[0], { type: "up" });
    };
    const { send } = watch(room, seats[0]);
    due = Date.now() + 1000;
    await up(5);
    await vi.advanceTimersByTimeAsync(900);
    expect(viewOf(room, seats[0].id).state).toBe(5);
    await vi.advanceTimersByTimeAsync(200);
    expect(send).toHaveBeenLastCalledWith(
      "room",
      expect.objectContaining({ state: 100 })
    );

    const other = open("Ben");
    due = Date.now() + 1000;
    for (let i = 0; i < 6; i++) {
      await play(other.room, other.seats[0], { type: "up" });
    }
    await vi.advanceTimersByTimeAsync(5000);
    expect(viewOf(other.room, other.seats[0].id).state).toBe(6);
  });

  it("shows the others where one points, and only what is a place", () => {
    const { room, seats } = open("Anna", "Ben");
    const anna = watch(room, seats[0]).send;
    const ben = watch(room, seats[1]).send;
    anna.mockClear();
    const at = { at: "word-3", x: 0.51234, y: 7 };
    point(room, seats[0], at);
    expect(ben).toHaveBeenLastCalledWith("point", {
      id: seats[0].id,
      point: { at: "word-3", x: 0.512, y: 1 },
    });
    expect(anna).not.toHaveBeenCalled();
    // Pressed is said along, and nothing but true counts.
    const pen = { at: "field", x: 0.5, y: 0.5 };
    expect(readPoint({ ...pen, down: true })).toEqual({ ...pen, down: true });
    expect(readPoint({ ...pen, down: "yes" })).toEqual(pen);
    for (const bad of [null, "x", { at: "<b>", x: 0, y: 0 }, { at: "a" }]) {
      expect(readPoint(bad)).toBeNull();
    }
  });

  it("has a chat, open when the game says so, that a reload still finds", async () => {
    const { room, seats } = open("Anna", "Ben");
    const [anna, ben] = seats;
    const { send } = watch(room, ben);
    expect(send).toHaveBeenLastCalledWith("chat", []);
    say(room, anna, " Hallo  Ben ");
    const line = { n: 1, id: anna.id, name: "Anna", text: "Hallo Ben" };
    expect(send).toHaveBeenLastCalledWith("chat", [
      expect.objectContaining(line),
    ]);
    expect(() => say(room, anna, "  ")).toThrow(RoomError);
    say(room, ben, "Na");

    const later = watch(room, ben).send;
    expect(later).toHaveBeenLastCalledWith("chat", [
      expect.objectContaining(line),
      expect.objectContaining({ n: 2, id: ben.id }),
    ]);
    // Never what someone's secret is.
    expect(JSON.stringify(later.mock.calls)).not.toContain(anna.secret);

    // Whoever goes takes their lines along; only the last ones are kept.
    await leave(room, anna);
    expect(room.chat.map(({ n }) => n)).toEqual([2]);
    for (let i = 0; i < 60; i++) say(room, ben, `Nummer ${i}`);
    expect(room.chat).toHaveLength(50);
    expect(room.chat.at(-1)).toMatchObject({ n: 62, text: "Nummer 59" });

    for (let i = 0; i < 3; i++) await play(room, ben, { type: "up" });
    expect(viewOf(room, ben.id).chats).toBe(false);
    expect(() => say(room, ben, "Psst")).toThrow(RoomError);
  });

  it("sends out who the game says is asleep – they may come back", async () => {
    const { room, seats } = open("Schlafmütze");
    const { send } = watch(room, seats[0]);
    due = Date.now() + 1000;
    for (let i = 0; i < 5; i++) await play(room, seats[0], { type: "up" });
    await vi.advanceTimersByTimeAsync(1100);
    expect(send).toHaveBeenLastCalledWith("gone", { reason: "asleep" });
    expect(findRoom(room.code)).toBe(room);
    const back = join(room, { name: "Wach" }, "de");
    expect(viewOf(room, back.id).host).toBe(back.id);
    await leave(room, back);
    expect(findRoom(room.code)).toBeNull();
  });

  it("lets who came with a link look on, and in by their name", async () => {
    const { room, seats } = open("Anna");
    const { send } = watch(room, seats[0]);
    const guest = knock(room, { name: "Ben", avatar: 4 }, "de");
    const { send: sees } = watch(room, guest);
    // Everyone sees somebody is coming, the game doesn't count them.
    expect(send.mock.lastCall?.[1].members[1]).toMatchObject({
      id: guest.id,
      name: "",
      avatar: 4,
    });
    await play(room, seats[0], { type: "up" });
    expect(known).toEqual(["Anna"]);
    expect(sees).toHaveBeenLastCalledWith(
      "room",
      expect.objectContaining({ you: guest.id, state: 1 })
    );
    expect(() => join(room, { name: " " }, "de", guest)).toThrow("name");
    expect(join(room, { name: "anna" }, "de", guest)).toBe(guest);
    expect(viewOf(room, guest.id).members).toHaveLength(2);
    await play(room, seats[0], { type: "up" });
    expect(known).toEqual(["Anna", "anna 2"]);
  });

  it("forgets who came with a link and went without a name", async () => {
    const { room, seats } = open("Anna");
    watch(room, seats[0]);
    const { stop } = watch(room, knock(room, {}, "de"));
    // Never even connected.
    knock(room, {}, "de");
    expect(room.seats.size).toBe(3);
    await vi.advanceTimersByTimeAsync(5000);
    expect(room.seats.size).toBe(2);
    stop();
    await vi.advanceTimersByTimeAsync(5000);
    expect([...room.seats.keys()]).toEqual([seats[0].id]);
  });

  it("has nobody without a name as its host", async () => {
    const { room, seats } = open("Anna");
    const guest = knock(room, {}, "de");
    watch(room, guest);
    const { stop } = watch(room, seats[0]);
    stop();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(room.host).toBe(seats[0].id);
    // In by now – and the host still away.
    join(room, { name: "Ben" }, "de", guest);
    await vi.advanceTimersByTimeAsync(31_000);
    expect(room.host).toBe(guest.id);

    const left = open("Cem");
    const last = knock(left.room, {}, "de");
    watch(left.room, last);
    await leave(left.room, left.seats[0]);
    expect(left.room.host).toBe("");
    join(left.room, { name: "Dora" }, "de", last);
    expect(left.room.host).toBe(last.id);
  });

  it("forgives a reload, then shows someone as away and passes the host on", () => {
    const { room, seats } = open("Anna", "Ben");
    const anna = watch(room, seats[0]);
    watch(room, seats[1]);
    const online = () => viewOf(room, seats[1].id).members[0].online;
    anna.stop();
    vi.advanceTimersByTime(1000);
    const again = watch(room, seats[0]);
    vi.advanceTimersByTime(60_000);
    expect(online()).toBe(true);
    again.stop();
    vi.advanceTimersByTime(5000);
    expect(online()).toBe(false);
    expect(room.host).toBe(seats[0].id);
    vi.advanceTimersByTime(31_000);
    expect(room.host).toBe(seats[1].id);
  });

  it("lets go: leaving, being sent out by the host, the last one", async () => {
    const { room, seats } = open("Anna", "Ben", "Cem");
    const [anna, ben, cem] = seats;
    const { send } = watch(room, cem);
    await expect(remove(room, ben, cem.id)).rejects.toThrow("host");
    await remove(room, anna, cem.id);
    expect(send).toHaveBeenLastCalledWith("gone", { reason: "out" });
    expect(seatOf(room, `${cem.id}.${cem.secret}`)).toBeNull();
    await leave(room, anna);
    expect(room.host).toBe(ben.id);
    await leave(room, ben);
    expect(findRoom(room.code)).toBeNull();
  });

  it("is forgotten an hour after everyone went, or after a day", () => {
    const { room, seats } = open("Anna");
    watch(room, seats[0]).stop();
    vi.advanceTimersByTime(50 * 60_000);
    expect(findRoom(room.code)).toBe(room);
    vi.advanceTimersByTime(15 * 60_000);
    expect(findRoom(room.code)).toBeNull();

    const busy = open("Ben");
    watch(busy.room, busy.seats[0]);
    vi.advanceTimersByTime(25 * 60 * 60_000);
    expect(findRoom(busy.room.code)).toBeNull();
  });
});
