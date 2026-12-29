import { describe, expect, it } from "vitest";
import {
  angleOf,
  CARD,
  isAngle,
  LEVELS,
  makeCard,
  TURN,
  turned,
} from "@/features/ko/card";
import {
  inkBox,
  inkPath,
  offsets,
  packInk,
  packPaint,
  penFor,
  readInk,
  seenInk,
  unpackInk,
  unpackPaint,
} from "@/features/ko/ink";

const SEEDS = [0, 1, 42, 1234567, 2 ** 31 - 1];

describe("a card", () => {
  it("is the same for the same number, another for another", () => {
    expect(makeCard(7)).toEqual(makeCard(7));
    expect(makeCard(7)).not.toEqual(makeCard(8));
  });

  it("has more lines the easier it is", () => {
    for (const seed of SEEDS) {
      const { lines, shown } = makeCard(seed);
      expect(shown[1]).toBeGreaterThan(shown[2]);
      expect(shown[2]).toBeGreaterThan(shown[3]);
      expect(shown[3]).toBeGreaterThan(3);
      expect(shown[1]).toBe(lines.length);
    }
  });

  it("is full of lines however it is turned, up to its corners", () => {
    const least = { 1: 20_000, 2: 14_000, 3: 9000 };
    for (const seed of SEEDS) {
      const { lines, shown } = makeCard(seed);
      for (let angle = 0; angle < 360; angle += TURN) {
        const turn = turned(angle);
        for (const level of LEVELS) {
          let length = 0;
          const corners = [0, 0, 0, 0];
          for (const line of lines.slice(0, shown[level])) {
            for (let i = 0; i < line.length; i += 2) {
              const { x, y } = turn(line[i], line[i + 1]);
              if (x < 0 || y < 0 || x > CARD.width || y > CARD.height) continue;
              length += 8;
              const right = x > CARD.width - 240;
              const low = y > CARD.height - 240;
              if ((right || x < 240) && (low || y < 240)) {
                corners[Number(right) + 2 * Number(low)]++;
              }
            }
          }
          expect(length).toBeGreaterThan(least[level]);
          expect(Math.min(...corners)).toBeGreaterThan(0);
        }
      }
    }
  });

  it("turns in steps, within one full turn", () => {
    expect([0, 15, 345].every(isAngle)).toBe(true);
    expect([-15, 7, 360, 1.5, "15", null].some(isAngle)).toBe(false);
    expect([-15, 375, 720, 0].map(angleOf)).toEqual([345, 15, 0, 0]);
  });

  it("has fewer pieces than a drawing may name", () => {
    for (const seed of SEEDS) {
      const pieces = offsets(makeCard(seed)).at(-1) as number;
      expect(readInk([0, pieces])).toEqual([0, pieces]);
    }
  });
});

describe("ink", () => {
  it("is packed into runs and back", () => {
    const ink = new Set([5, 1, 2, 3, 9]);
    expect(packInk(ink)).toEqual([1, 3, 5, 1, 9, 1]);
    expect(unpackInk(packInk(ink))).toEqual(ink);
  });

  it("of several colors is packed into runs of one, and back", () => {
    const paint = new Map([
      [7, 2],
      [3, 0],
      [4, 0],
      [5, 1],
      [0, 0],
    ]);
    expect(packPaint(paint)).toEqual([0, 1, 0, 3, 2, 0, 5, 1, 1, 7, 1, 2]);
    expect(unpackPaint(packPaint(paint))).toEqual(paint);
  });

  it("is refused when it is none", () => {
    for (const bad of [
      "x",
      [1],
      [1, 0],
      [-1, 2],
      [0.5, 1],
      [5, 2, 6, 1],
      [0, 1e9],
      [null, 1],
    ]) {
      expect(readInk(bad)).toBeNull();
    }
    expect(readInk([])).toEqual([]);
  });
});

/** One line across, one down through its middle. */
const across = Array.from({ length: 41 }, (_, i) => [100 + i * 8, 300]).flat();
const down = Array.from({ length: 41 }, (_, i) => [260, 140 + i * 8]).flat();
const cross = { lines: [across, down], shown: { 1: 2, 2: 2, 3: 1 } };

describe("the pen", () => {
  it("follows the line that runs its way, not the one it crosses", () => {
    const ink = new Set<number>();
    const pen = penFor(cross, 1);
    let on: number | null = null;
    for (let x = 100; x < 420; x += 10) {
      on = pen.draw(ink, { x, y: 306 }, { x: x + 10, y: 307 }, 20, on);
    }
    expect([...ink].sort((a, b) => a - b)).toEqual(
      Array.from({ length: 40 }, (_, i) => i)
    );
  });

  it("draws nothing off the lines, or on lines not shown", () => {
    const ink = new Set<number>();
    penFor(cross, 1).draw(ink, { x: 500, y: 50 }, { x: 700, y: 60 }, 20, null);
    penFor(cross, 3).draw(
      ink,
      { x: 260, y: 150 },
      { x: 260, y: 220 },
      20,
      null
    );
    expect(ink.size).toBe(0);
  });

  it("leaves no gaps, and the eraser takes what is under it", () => {
    const ink = new Set<number>();
    const pen = penFor(cross, 1);
    pen.draw(ink, { x: 100, y: 300 }, { x: 420, y: 300 }, 20, null);
    expect(inkPath(cross, 1, ink).match(/M/g)).toHaveLength(1);
    pen.erase(ink, { x: 200, y: 290 }, { x: 200, y: 310 }, 14);
    expect(inkPath(cross, 1, ink).match(/M/g)).toHaveLength(2);
  });

  it("only shows ink on the lines of the level", () => {
    const ink = new Set([0, 45]);
    expect(inkPath(cross, 1, ink).match(/M/g)).toHaveLength(2);
    expect(inkPath(cross, 3, ink).match(/M/g)).toHaveLength(1);
    expect(LEVELS).toHaveLength(3);
  });

  it("draws on the lines where they are once turned", () => {
    // Upright, the line across runs down through the card's middle.
    const middle = Array.from({ length: 41 }, (_, i) => [320 + i * 8, 360]);
    const card = { lines: [middle.flat()], shown: { 1: 1, 2: 1, 3: 1 } };
    const ink = new Set<number>();
    const pen = penFor(card, 1, 90);
    pen.draw(ink, { x: 320, y: 360 }, { x: 640, y: 360 }, 8, null);
    expect(ink.size).toBe(0);
    pen.draw(ink, { x: 480, y: 200 }, { x: 480, y: 520 }, 8, null);
    expect(ink.size).toBe(40);
    expect(inkBox(card, 1, 90, ink)).toBe("305 185 350 350");
  });

  it("is only seen where the card's frame is", () => {
    // Along the card's lower edge – upright, most of it is beyond.
    const low = Array.from({ length: 101 }, (_, i) => [80 + i * 8, 700]);
    const card = { lines: [low.flat()], shown: { 1: 1, 2: 1, 3: 1 } };
    const ink = new Set(Array.from({ length: 100 }, (_, i) => i));
    expect(seenInk(card, 1, 0, ink)).toEqual(ink);
    expect(seenInk(card, 1, 180, ink)).toEqual(ink);
    const upright = seenInk(card, 1, 90, ink);
    expect(upright.size).toBeGreaterThan(80);
    expect(upright.size).toBeLessThan(100);
  });
});
