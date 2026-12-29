import { describe, expect, it } from "vitest";
import type { Level } from "@/features/ko/card";
import { packInk } from "@/features/ko/ink";
import {
  type Played,
  type Strike,
  trophiesOf,
} from "@/features/ko/server/trophies";

const TIME = 60_000;

/** A round someone played: so many pieces painted, done after so many seconds. */
const round = (
  id: string,
  pieces: number,
  seconds: number | null,
  level: Level = 2
): Played => ({
  id,
  name: id.toUpperCase(),
  color: 0,
  avatar: 0,
  level,
  ink: packInk(new Set(Array.from({ length: pieces }, (_, i) => i * 2))),
  took: seconds === null ? null : seconds * 1000,
});

const won = (rounds: Played[], strikes: Strike[] = []) =>
  Object.fromEntries(
    trophiesOf(rounds, strikes, TIME).map(({ kind, who, value }) => [
      kind,
      [who.map(({ id }) => id).join(), value],
    ])
  );

describe("the trophies", () => {
  it("go to who was best at something", () => {
    const rounds = [
      round("a", 5, 10, 3),
      round("b", 20, 30),
      round("c", 9, null),
      round("a", 5, 20, 3),
      round("b", 20, 50, 3),
      round("c", 9, 4),
    ];
    const strikes: Strike[] = [
      { struck: "a", by: null },
      { struck: "b", by: "c" },
      { struck: "c", by: null },
      { struck: "c", by: null },
      { struck: "chance", by: null },
      { struck: "chance", by: "c" },
    ];
    expect(won(rounds, strikes)).toEqual({
      hard: ["a", 2],
      // On average: not who was quick only once.
      quick: ["a", 15],
      right: ["c", 2],
      busy: ["b", 40],
      riddle: ["c", 2],
    });
  });

  it("are shared by equals, but not by everybody", () => {
    const strikes: Strike[] = [
      { struck: "a", by: null },
      { struck: "b", by: null },
    ];
    const two = [round("a", 5, 10, 3), round("b", 5, 10, 3)];
    expect(won(two, strikes)).toEqual({});
    expect(won([...two, round("c", 5, 10)], strikes)).toEqual({
      hard: ["a,b", 1],
      right: ["a,b", 1],
    });
  });

  it("are none for what nobody did", () => {
    expect(won([])).toEqual({});
    expect(won([round("a", 5, null), round("b", 6, null)])).toEqual({
      busy: ["b", 6],
    });
  });
});
