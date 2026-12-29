import { beforeEach, describe, expect, it, vi } from "vitest";
import { offsets, packInk, seenInk } from "@/features/ko/ink";
import type { KoAction, KoView } from "@/features/ko/protocol";
import { cardOf } from "@/features/ko/server/cards";
import { createKo } from "@/features/ko/server/game";
import type { Member } from "@/features/rooms/protocol";
import type { Game, Table } from "@/features/rooms/server/game";
import type { Word } from "@/features/words/word";

const WORDS: Word[] = [
  ...Array.from({ length: 40 }, (_, i) => {
    const letters = String.fromCharCode(97 + (i % 26)).repeat(1 + (i % 3) + 1);
    return { de: `De${letters}${"x".repeat(i % 7)}`, en: `En${letters}${i}` };
  }),
  { de: "Nurdeutsch" },
  ...Array.from({ length: 20 }, (_, i) => ({
    de: `Schwer${"y".repeat(i + 1)}`,
    en: `Hard${"y".repeat(i + 1)}`,
    difficulty: "hard" as const,
  })),
];

const suggest = vi.fn(async () => "sent" as const);

/** A table of players, playing by the rules alone – no room around it. */
const table = (...names: string[]) => {
  const game = createKo({
    words: async () => WORDS,
    suggest,
  }) as Game<unknown>;
  const state = game.create();
  const members: Member[] = names.map((name, color) => ({
    id: name,
    name,
    color,
    avatar: color,
    locale: "de",
    online: true,
  }));
  /** Goes for good – as the room does it. */
  const leave = async (id: string) => {
    members.splice(
      members.findIndex((m) => m.id === id),
      1
    );
    await game.left?.(state, id, { members, dismiss: () => undefined });
  };
  /** A move, and then whoever it sent out. */
  const step = async (run: (table: Table) => unknown) => {
    const out: string[] = [];
    await run({ members: [...members], dismiss: (id) => out.push(id) });
    for (const id of out) await leave(id);
  };
  const act = (me: string, action: KoAction) =>
    step((now) =>
      game.act(state, action as never, { ...now, me, host: me === names[0] })
    );
  const see = (me: string) =>
    game.view(state, me, { members, dismiss: () => undefined }) as KoView;
  /** The time is up. */
  const ring = () => step((now) => game.ring?.(state, now));
  return {
    members,
    ring,
    loose: () => game.loose(state),
    chats: () => game.chats(state),
    alarm: () => game.alarm?.(state) ?? null,
    act,
    /** Starts a round, countdown and all. */
    round: async () => {
      await act(names[0], {
        type: see(names[0]).phase === "lobby" ? "start" : "next",
      });
      await ring();
    },
    see,
    leave,
  };
};

type Players = ReturnType<typeof table>;

/** A stroke on one's card, where it can be seen. */
const stroke = (t: Players, me: string, angle = 0) => {
  const { seed, level } = t.see(me).card;
  const card = cardOf(seed);
  const all = Array.from(
    { length: offsets(card).at(-1) as number },
    (_, i) => i
  );
  const [first] = packInk(seenInk(card, level, angle, new Set(all)));
  return { ink: [first, 5], angle };
};

const drawAll = async (t: Players, names: string[]) => {
  for (const me of names) {
    await t.act(me, { type: "done", ...stroke(t, me) });
  }
};

/** Everybody strikes, in turn – right ones or wrong ones. */
const strikeAll = async (t: Players, names: string[], right: boolean) => {
  const own = new Map(names.map((me) => [t.see(me).word, me]));
  while (t.see(names[0]).phase === "guess") {
    const { turn, table: words } = t.see(names[0]);
    const me = turn?.id as string;
    const id = words.findIndex(
      ({ word, struck }) =>
        !struck && own.has(word) !== right && own.get(word) !== me
    );
    await t.act(me, { type: "strike", id });
  }
};

beforeEach(() => suggest.mockClear());

describe("Kritzel-Omen", () => {
  it("needs two, and the host to start", async () => {
    await expect(table("a").act("a", { type: "start" })).rejects.toThrow(
      "fewPlayers"
    );
    const t = table("a", "b");
    await expect(t.act("b", { type: "start" })).rejects.toThrow("host");
    for (const rounds of [2, 11, 3.5]) {
      await expect(t.act("a", { type: "rounds", rounds })).rejects.toThrow();
    }
    await t.act("a", { type: "rounds", rounds: 3 });
    await t.round();
    expect(t.see("b")).toMatchObject({ phase: "draw", round: 1, rounds: 3 });
  });

  it("gives everyone a card and a word of their own, and tells no one else", async () => {
    const t = table("a", "b", "c");
    await t.round();
    const views = ["a", "b", "c"].map(t.see);
    expect(new Set(views.map((v) => v.word)).size).toBe(3);
    expect(new Set(views.map((v) => v.card.seed)).size).toBe(3);
    expect(JSON.stringify(views[0])).not.toContain(`"${views[1].word}"`);
  });

  it("counts down ten seconds, and back when the host calls it off", async () => {
    const t = table("a", "b");
    await t.act("a", { type: "start" });
    expect(t.see("b").phase).toBe("ready");
    expect(t.see("b").timeLeft).toBeGreaterThan(9000);
    expect(t.alarm()).toBeGreaterThan(Date.now() + 9000);
    await expect(t.act("b", { type: "stop" })).rejects.toThrow("host");
    await t.act("a", { type: "stop" });
    expect(t.see("b")).toMatchObject({ phase: "lobby", timeLeft: null });
    expect(t.alarm()).toBeNull();

    await t.round();
    await drawAll(t, ["a", "b"]);
    await strikeAll(t, ["a", "b"], true);
    await t.act("a", { type: "next" });
    await t.act("a", { type: "stop" });
    // Called off between rounds: a break, until the host goes on.
    expect(t.see("b")).toMatchObject({
      phase: "reveal",
      round: 1,
      paused: true,
      timeLeft: null,
    });
  });

  it("lets them chat, but not while a word could be given away", async () => {
    const t = table("a", "b");
    expect(t.chats()).toBe(true);
    await t.act("a", { type: "start" });
    expect(t.chats()).toBe(true);
    await t.ring();
    expect([t.see("a").phase, t.chats()]).toEqual(["draw", false]);
    await drawAll(t, ["a", "b"]);
    expect([t.see("a").phase, t.chats()]).toEqual(["guess", false]);
    await strikeAll(t, ["a", "b"], true);
    expect([t.see("a").phase, t.chats()]).toEqual(["reveal", true]);
  });

  it("goes on by itself when the time is up, from round to round", async () => {
    const t = table("a", "b");
    await t.act("a", { type: "rounds", rounds: 3 });
    await t.act("a", { type: "start" });
    for (let round = 1; round <= 3; round++) {
      if (round > 1) await t.ring();
      expect(t.see("a").phase).toBe("ready");
      await t.ring();
      expect(t.see("a")).toMatchObject({ phase: "draw", round });
      for (const me of ["a", "b"]) {
        await t.act(me, { type: "ink", ...stroke(t, me) });
      }
      await t.ring();
      // Nobody strikes: chance does – never the word of whose turn it is.
      expect(t.see("a").phase).toBe("guess");
      const first = t.see("a").turn?.id as string;
      await t.ring();
      const chosen = t.see(first).table.find((w) => w.struck);
      expect(chosen).toMatchObject({ struck: "chance", mine: false });
      await t.ring();
      expect(t.see("a").phase).toBe("reveal");
      expect(t.see("a").mistakes).toHaveLength(round);
    }
    await t.ring();
    expect(t.see("a")).toMatchObject({ phase: "end", timeLeft: null });
  });

  it("pauses for the host – in a round only at its end", async () => {
    const t = table("a", "b");
    await expect(t.act("a", { type: "pause", on: true })).rejects.toThrow(
      "late"
    );
    await t.round();
    await expect(t.act("b", { type: "pause", on: true })).rejects.toThrow(
      "host"
    );
    await t.act("a", { type: "pause", on: true });
    expect(t.see("b").paused).toBe(true);
    expect(t.see("b").timeLeft).toBeGreaterThan(0);
    await drawAll(t, ["a", "b"]);
    expect(t.see("b").timeLeft).toBeGreaterThan(0);
    await strikeAll(t, ["a", "b"], true);
    expect(t.see("b")).toMatchObject({ phase: "reveal", timeLeft: null });
    expect(t.alarm()).toBeNull();
    await t.act("a", { type: "pause", on: false });
    expect(t.alarm()).toBeGreaterThan(Date.now());
    await t.act("a", { type: "pause", on: true });
    await t.act("a", { type: "next" });
    expect(t.see("b")).toMatchObject({ phase: "ready", paused: false });
  });

  it("has a minute between rounds, or ten seconds if the host wants", async () => {
    const t = table("a", "b");
    expect(t.loose()).toBe(true);
    await t.act("a", { type: "start" });
    expect(t.loose()).toBe(true);
    await t.ring();
    await drawAll(t, ["a", "b"]);
    await strikeAll(t, ["a", "b"], true);
    // What is shown runs from 60 down to the countdown's 10.
    expect(t.see("b").timeLeft).toBeGreaterThan(59_000);
    expect(t.alarm()).toBeLessThanOrEqual(Date.now() + 50_000);
    await t.act("a", { type: "next" });
    expect(t.see("b").phase).toBe("ready");
    expect(t.see("b").timeLeft).toBeLessThanOrEqual(10_000);
    expect(t.loose()).toBe(false);
  });

  it("gives the time to draw the host sets", async () => {
    const t = table("a", "b");
    for (const seconds of [10, 130, 25, Number.NaN]) {
      await expect(t.act("a", { type: "time", seconds })).rejects.toThrow();
    }
    await expect(t.act("b", { type: "time", seconds: 20 })).rejects.toThrow(
      "host"
    );
    await t.act("a", { type: "time", seconds: 20 });
    await t.round();
    expect(t.see("b").drawTime).toBe(20);
    expect(t.see("b").timeLeft).toBeLessThanOrEqual(20_000);
  });

  it("deals normal or hard words, as the host sets it before the game", async () => {
    const t = table("a", "b");
    const hard = { type: "difficulty", difficulty: "hard" } as const;
    await expect(t.act("b", hard)).rejects.toThrow("host");
    await expect(
      t.act("a", { type: "difficulty", difficulty: "no" } as never)
    ).rejects.toThrow("unknown");
    await t.act("a", hard);
    // The others see it at once.
    expect(t.see("b").difficulty).toBe("hard");
    await t.act("a", { type: "start" });
    const normal = { type: "difficulty", difficulty: "normal" } as const;
    await expect(t.act("a", normal)).rejects.toThrow("late");
    await t.ring();
    await drawAll(t, ["a", "b"]);
    expect(t.see("b").table.every((w) => w.word.startsWith("Schwer"))).toBe(
      true
    );
    await strikeAll(t, ["a", "b"], true);
    await expect(t.act("a", normal)).rejects.toThrow("late");
    // Who drew what stays in view while the next round counts down.
    await t.act("a", { type: "next" });
    expect(t.see("b")).toMatchObject({ phase: "ready", difficulty: "hard" });
    expect(t.see("b").table).toHaveLength(4);
    expect(t.see("b").drawings[0].word).toBeTruthy();
    await t.ring();
    expect(t.see("b")).toMatchObject({
      phase: "draw",
      table: [],
      drawings: [],
    });
  });

  it("repeats a round with too few drawings while enough are there", async () => {
    const t = table("a", "b");
    await t.round();
    await t.act("a", { type: "done", ...stroke(t, "a") });
    // Thinking, but not asleep.
    await t.act("b", { type: "here" });
    await t.ring();
    expect(t.members).toHaveLength(2);
    expect(t.see("a")).toMatchObject({
      phase: "ready",
      round: 0,
      note: "fewDrawings",
    });
    await t.ring();
    expect(t.see("a")).toMatchObject({ phase: "draw", round: 1, note: null });
  });

  it("sends out who did nothing until the time was up", async () => {
    const t = table("a", "b", "c");
    await t.round();
    await t.act("a", { type: "done", ...stroke(t, "a") });
    await t.act("b", { type: "ink", ...stroke(t, "b") });
    // An empty drawing is nothing.
    await t.act("c", { type: "ink", ink: [], angle: 0 });
    await t.ring();
    expect(t.members.map((m) => m.id)).toEqual(["a", "b"]);
    expect(t.see("a")).toMatchObject({ phase: "guess", asleep: ["c"] });
    expect(t.see("a").table).toHaveLength(4);
  });

  it("sends nobody out when the host doesn't wait for them", async () => {
    const t = table("a", "b", "c");
    await t.round();
    for (const me of ["a", "b"]) {
      await t.act(me, { type: "done", ...stroke(t, me) });
    }
    await t.act("a", { type: "go" });
    await strikeAll(t, ["a", "b"], true);
    expect(t.members).toHaveLength(3);
  });

  it("sends out who was away for a whole round, not who came late", async () => {
    const t = table("a", "b", "c", "d");
    t.members[2].online = false;
    t.members[3].online = false;
    await t.round();
    t.members[3].online = true;
    await drawAll(t, ["a", "b"]);
    await strikeAll(t, ["a", "b"], true);
    expect(t.members.map((m) => m.id)).toEqual(["a", "b", "d"]);
    expect(t.see("a").asleep).toEqual(["c"]);
  });

  it("is over when too few are left", async () => {
    const t = table("a", "b");
    await t.round();
    await t.act("a", { type: "done", ...stroke(t, "a") });
    await t.ring();
    expect(t.members).toHaveLength(1);
    expect(t.see("a")).toMatchObject({
      phase: "lobby",
      round: 0,
      note: "fewPlayers",
      asleep: ["b"],
    });

    const left = table("a", "b");
    await left.round();
    await drawAll(left, ["a", "b"]);
    await left.leave("b");
    expect(left.see("a")).toMatchObject({ phase: "lobby", note: "fewPlayers" });
  });

  it("goes on when the last one everybody waited for leaves", async () => {
    const t = table("a", "b", "c");
    await t.round();
    for (const me of ["a", "b"]) {
      await t.act(me, { type: "done", ...stroke(t, me) });
    }
    await t.leave("c");
    expect(t.see("a").phase).toBe("guess");
  });

  it("waits between rounds while too few are there", async () => {
    const t = table("a", "b");
    await t.round();
    await drawAll(t, ["a", "b"]);
    await strikeAll(t, ["a", "b"], true);
    t.members[1].online = false;
    await t.ring();
    expect(t.see("a")).toMatchObject({ phase: "reveal", paused: true });
  });

  it("stays where it was when too few are left as the countdown ends", async () => {
    const t = table("a", "b");
    await t.act("a", { type: "start" });
    t.members[1].online = false;
    await t.ring();
    expect(t.see("a")).toMatchObject({
      phase: "lobby",
      round: 0,
      note: "fewPlayers",
    });
  });

  it("keeps the card between rounds; it only changes while none is on", async () => {
    const t = table("a", "b");
    const { seed } = t.see("a").card;
    await t.act("b", { type: "swap" });
    await t.act("a", { type: "start" });
    await t.act("a", { type: "level", level: 3 });
    await t.ring();
    const swapped = t.see("b").card.seed;
    expect(t.see("a").card).toEqual({ seed, level: 3 });
    expect(t.loose()).toBe(false);
    await expect(t.act("a", { type: "swap" })).rejects.toThrow("late");
    await expect(t.act("a", { type: "level", level: 1 })).rejects.toThrow(
      "late"
    );
    await drawAll(t, ["a", "b"]);
    await strikeAll(t, ["a", "b"], true);
    // Who one is was settled with the start of the game.
    expect(t.loose()).toBe(false);
    await t.act("b", { type: "swap" });
    // What is on the table stays as it was drawn.
    const drawn = t.see("a").drawings.find((d) => d.id === "b");
    expect(drawn?.seed).toBe(swapped);
    await t.act("a", { type: "next" });
    await t.ring();
    expect(t.see("a")).toMatchObject({ round: 2, card: { seed }, ink: [] });
    expect(t.see("b").card.seed).not.toBe(swapped);
  });

  it("keeps a drawing while it grows, and wants one to be done", async () => {
    const t = table("a", "b");
    await t.round();
    await expect(
      t.act("a", { type: "done", ink: [], angle: 0 })
    ).rejects.toThrow("empty");
    await t.act("a", { type: "ink", ink: [3, 4], angle: 30 });
    expect(t.see("a")).toMatchObject({ ink: [3, 4], angle: 30 });
    expect(t.see("b")).toMatchObject({ ink: [], angle: 0 });
  });

  it("lets everyone turn their card, only while drawing", async () => {
    const t = table("a", "b");
    await t.round();
    for (const angle of [7, 360, -15, undefined]) {
      await expect(
        t.act("a", { type: "ink", ink: [], angle: angle as number })
      ).rejects.toThrow("unknown");
    }
    const { ink } = stroke(t, "a", 45);
    await t.act("a", { type: "done", ink, angle: 45 });
    await drawAll(t, ["b"]);
    const turned = () =>
      t.see("b").drawings.map(({ id, angle }) => [id, angle]);
    expect(Object.fromEntries(turned())).toEqual({ a: 45, b: 0 });
    // Too late now.
    await t.act("a", { type: "ink", ink, angle: 90 });
    expect(Object.fromEntries(turned())).toEqual({ a: 45, b: 0 });
    // The next round begins with it as it was dealt.
    await strikeAll(t, ["a", "b"], true);
    await t.round();
    expect(t.see("a")).toMatchObject({ phase: "draw", ink: [], angle: 0 });
  });

  it("has a card in the lobby that all paint, one over the other", async () => {
    const t = table("a", "b");
    const paint = (me: string, ...ink: number[]) =>
      t.act(me, { type: "paint", ink });
    await paint("a", 3, 4);
    await paint("b", 5, 1, 9, 2);
    expect(t.see("a").paint).toEqual({
      strokes: 2,
      runs: [3, 2, 0, 5, 1, 1, 6, 1, 0, 9, 2, 1],
    });
    await expect(paint("a", 3)).rejects.toThrow("unknown");
    await t.act("a", { type: "start" });
    await paint("a", 5, 1);
    expect(t.see("b").paint?.runs).toEqual([3, 4, 0, 9, 2, 1]);
    // Too late, and gone with the next game.
    await t.ring();
    await paint("a", 20, 1);
    expect(t.see("a").paint).toBeNull();
    await t.leave("b");
    expect(t.see("a")).toMatchObject({
      phase: "lobby",
      paint: { strokes: 4, runs: [] },
    });
  });

  it("keeps only what is in the frame as the card lies", async () => {
    const t = table("a", "b");
    await t.round();
    const { seed, level } = t.see("a").card;
    const card = cardOf(seed);
    const every = [0, offsets(card)[card.shown[level]]];
    await t.act("a", { type: "done", ink: every, angle: 90 });
    await drawAll(t, ["b"]);
    const { ink } = t.see("b").drawings.find(({ id }) => id === "a") ?? {};
    const all = new Set(Array.from({ length: every[1] }, (_, i) => i));
    expect(ink).toEqual(packInk(seenInk(card, level, 90, all)));
    expect(ink).not.toEqual(every);
  });

  it("lays out twice as many words as drawn, and doesn't say whose", async () => {
    const t = table("a", "b", "c");
    await t.round();
    await drawAll(t, ["a", "b", "c"]);
    const { phase, table: words, drawings } = t.see("a");
    expect(phase).toBe("guess");
    expect(words).toHaveLength(6);
    expect(drawings).toHaveLength(3);
    expect(words.filter((w) => w.mine)).toHaveLength(1);
    expect(words.every((w) => !("by" in w))).toBe(true);
    expect(drawings.every((d) => !("word" in d))).toBe(true);
  });

  it("lets everyone strike one in turn – not their own", async () => {
    const t = table("a", "b");
    await t.round();
    await drawAll(t, ["a", "b"]);
    const own = t.see("a").table.findIndex((w) => w.mine);
    expect(t.see("a").turn).toEqual({ id: "a", open: false });
    await expect(t.act("a", { type: "strike", id: own })).rejects.toThrow(
      "ownWord"
    );
    await expect(t.act("b", { type: "strike", id: 0 })).rejects.toThrow(
      "notYou"
    );
    await expect(t.act("a", { type: "strike", id: 99 })).rejects.toThrow(
      "late"
    );
    await strikeAll(t, ["a", "b"], true);
    expect(t.see("b")).toMatchObject({ phase: "reveal", mistakes: [0] });
  });

  it("counts struck words that were drawn as mistakes", async () => {
    const t = table("a", "b");
    await t.round();
    await drawAll(t, ["a", "b"]);
    await strikeAll(t, ["a", "b"], false);
    expect(t.see("a").mistakes).toEqual([2]);
    expect(t.see("a").drawings[0].word).toBeTruthy();
  });

  it("goes on without someone who is away", async () => {
    const t = table("a", "b", "c");
    await t.round();
    t.members[2].online = false;
    await drawAll(t, ["a", "b"]);
    expect(t.see("a").phase).toBe("guess");
    expect(t.see("a").table).toHaveLength(4);
    t.members[0].online = false;
    expect(t.see("b").turn).toEqual({ id: "a", open: true });
    const id = t.see("b").table.findIndex((w) => !w.mine);
    await t.act("b", { type: "strike", id });
    expect(t.see("b").turn?.id).toBe("b");
  });

  it("speaks to everyone in their language, with words both have", async () => {
    const t = table("a", "b");
    t.members[1].locale = "en";
    await t.round();
    expect(t.see("a").word).toMatch(/^De/);
    expect(t.see("b").word).toMatch(/^En/);
    await drawAll(t, ["a", "b"]);
    expect(t.see("b").table.every((w) => w.word.startsWith("En"))).toBe(true);
    const at = t.see("b").table.findIndex((w) => w.mine);
    expect(t.see("a").table[at].mine).toBe(false);
  });

  it("has trophies at the end of a game, and none in the next", async () => {
    const t = table("a", "b");
    await t.act("a", { type: "rounds", rounds: 3 });
    await t.act("b", { type: "level", level: 3 });
    const clock = vi.spyOn(Date, "now");
    const start = Date.now();
    for (let round = 1; round <= 3; round++) {
      await t.round();
      await t.act("a", { type: "done", ...stroke(t, "a") });
      await t.act("a", { type: "undone" });
      clock.mockReturnValue(start + round * 60_000);
      await t.act("a", { type: "ink", ...stroke(t, "a") });
      await t.act("a", { type: "done", ...stroke(t, "a") });
      clock.mockReturnValue(start + round * 60_000 + 1);
      await t.act("b", { type: "done", ...stroke(t, "b") });
      await strikeAll(t, ["a", "b"], true);
      expect(t.see("a").trophies).toEqual([]);
    }
    clock.mockRestore();
    await t.act("a", { type: "next" });
    const { trophies } = t.see("b");
    expect(trophies).toContainEqual(
      expect.objectContaining({
        kind: "hard",
        who: [{ id: "b", name: "b", color: 1, avatar: 1 }],
        value: 3,
      })
    );
    // Taking back “done” takes back the time: it counts when it is final.
    expect(trophies.find(({ kind }) => kind === "quick")?.who).toMatchObject([
      { id: "a" },
    ]);
    // Both struck all they could rightly: nobody was better.
    expect(trophies.some(({ kind }) => kind === "right")).toBe(false);
    await t.act("a", { type: "again" });
    expect(t.see("a").trophies).toEqual([]);
  });

  it("votes on new words beside the result, whoever likes", async () => {
    const t = table("a", "b", "c");
    const names = ["a", "b", "c"];
    await t.act("a", { type: "rounds", rounds: 3 });
    for (let round = 1; round <= 3; round++) {
      await t.round();
      await drawAll(t, names);
      await strikeAll(t, names, true);
    }
    await expect(
      t.act("a", { type: "suggest", word: "Platypus" })
    ).rejects.toThrow("late");
    await t.act("a", { type: "next" });
    // The result is there at once, and no clock runs.
    expect(t.see("a")).toMatchObject({ phase: "end", timeLeft: null });
    await expect(t.act("a", { type: "suggest", word: "1337" })).rejects.toThrow(
      "badWord"
    );
    await expect(
      t.act("a", { type: "suggest", word: "nur-deutsch" })
    ).rejects.toThrow("knownWord");
    t.members[0].locale = "en";
    await t.act("a", { type: "suggest", word: " Platypus " });
    await expect(
      t.act("b", { type: "suggest", word: "platypus" })
    ).rejects.toThrow("knownWord");
    for (const word of ["Kaulquappe", "Lurch", "Molch"]) {
      await t.act("b", { type: "suggest", word });
    }
    await expect(t.act("b", { type: "suggest", word: "Unke" })).rejects.toThrow(
      "late"
    );
    expect(t.see("c").suggestions).toHaveLength(4);
    expect(t.see("c").suggestions[0]).toMatchObject({
      word: "Platypus",
      by: { id: "a" },
      voters: [],
    });
    expect(t.alarm()).toBeNull();

    // With the first vote the clock starts, without any it stops.
    await expect(t.act("a", { type: "vote", id: 9 })).rejects.toThrow();
    await t.act("a", { type: "vote", id: 0 });
    expect(t.see("b").timeLeft).toBeGreaterThan(50_000);
    await t.act("a", { type: "vote", id: null });
    expect(t.see("b").timeLeft).toBeNull();
    await t.act("a", { type: "vote", id: 0 });
    await t.act("b", { type: "vote", id: 1 });
    await t.act("b", { type: "vote", id: 0 });
    expect(t.see("c").suggestions[0].voters).toEqual(["a", "b"]);
    expect(t.see("c").timeLeft).toBeGreaterThan(50_000);
    // Everyone has: a moment to think again.
    await t.act("c", { type: "vote", id: 1 });
    expect(t.see("c").timeLeft).toBeLessThanOrEqual(10_000);
    expect(suggest).not.toHaveBeenCalled();
    await t.ring();
    expect(suggest).toHaveBeenCalledExactlyOnceWith({
      word: "Platypus",
      locale: "en",
      votes: 2,
    });
    expect(t.see("b")).toMatchObject({
      phase: "end",
      timeLeft: null,
      winner: { id: 0, votes: 2, outcome: "sent" },
    });
    await expect(t.act("c", { type: "vote", id: 0 })).rejects.toThrow("late");
    // Every drawing of the game, only now.
    expect(t.see("b").gallery).toHaveLength(9);
    expect(t.see("b").gallery[0]).toMatchObject({ round: 1, angle: 0 });
    // A new game with the same people; everything can be set again.
    await t.act("a", { type: "again" });
    expect(t.members).toHaveLength(3);
    expect(t.loose()).toBe(true);
    await t.act("a", { type: "rounds", rounds: 5 });
    await t.act("a", { type: "time", seconds: 40 });
    expect(t.see("b")).toMatchObject({
      phase: "lobby",
      winner: null,
      rounds: 5,
      drawTime: 40,
    });
    expect(t.see("b").gallery).toEqual([]);
    await t.round();
    expect(t.see("b")).toMatchObject({ phase: "draw", round: 1, mistakes: [] });
  });

  it("starts anew at any time, and hands in the word that leads", async () => {
    const play = async () => {
      const t = table("a", "b");
      await t.act("a", { type: "rounds", rounds: 3 });
      for (let round = 1; round <= 3; round++) {
        await t.round();
        await drawAll(t, ["a", "b"]);
        await strikeAll(t, ["a", "b"], true);
      }
      await t.act("a", { type: "next" });
      return t;
    };
    // Nobody took part.
    const quiet = await play();
    await quiet.act("b", { type: "suggest", word: "Lurch" });
    await quiet.act("a", { type: "again" });
    expect(quiet.see("b")).toMatchObject({ phase: "lobby", suggestions: [] });
    expect(suggest).not.toHaveBeenCalled();
    // In the middle of the vote.
    const busy = await play();
    await busy.act("b", { type: "suggest", word: "Lurch" });
    await busy.act("b", { type: "vote", id: 0 });
    await busy.act("a", { type: "again" });
    expect(busy.see("b")).toMatchObject({ phase: "lobby", winner: null });
    expect(busy.alarm()).toBeNull();
    expect(suggest).toHaveBeenCalledOnce();
  });

  it("refuses what it doesn't know", async () => {
    const t = table("a", "b");
    await expect(t.act("a", { type: "nope" } as never)).rejects.toThrow();
    await expect(t.act("a", {} as never)).rejects.toThrow();
  });
});
