import { describe, expect, it } from "vitest";
import { CARD, LEVELS, makeCard } from "@/features/ko/card";
import {
  inkPath,
  offsets,
  packInk,
  penFor,
  readInk,
  unpackInk,
} from "@/features/ko/ink";

const SEEDS = [0, 1, 42, 1234567, 2 ** 31 - 1];

describe("a card", () => {
  it("is the same for the same number, another for another", () => {
    expect(makeCard(7)).toEqual(makeCard(7));
    expect(makeCard(7)).not.toEqual(makeCard(8));
  });

  it("has more lines the easier it is, and none beyond its edge", () => {
    for (const seed of SEEDS) {
      const { lines, shown } = makeCard(seed);
      expect(shown[1]).toBeGreaterThan(shown[2]);
      expect(shown[2]).toBeGreaterThan(shown[3]);
      expect(shown[3]).toBeGreaterThan(3);
      expect(shown[1]).toBe(lines.length);
      for (const line of lines) {
        for (let i = 0; i < line.length; i += 2) {
          expect(line[i]).toBeGreaterThan(0);
          expect(line[i]).toBeLessThan(CARD.width);
          expect(line[i + 1]).toBeGreaterThan(0);
          expect(line[i + 1]).toBeLessThan(CARD.height);
        }
      }
    }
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
});
