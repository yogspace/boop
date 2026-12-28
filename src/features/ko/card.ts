/**
 * A card of Kritzel-Omen: a sheet full of dotted lines, crossing and looping,
 * to find a drawing in. Made from a number (its seed) – on the server only
 * (server/cards.ts): browsers round sines differently, and two players must
 * never see two different cards.
 *
 * The three densities are one card: the lines come in order, each laid into
 * the emptiest spot, and a density shows the first so many of them. So
 * moving the slider adds or takes away lines, and what is drawn on the ones
 * that stay stays too.
 *
 * Client-safe but for `makeCard`, which only the server calls.
 */

export const CARD = { width: 960, height: 720 } as const;

/** A line's points are this far apart. */
export const STEP = 8;

/** 1 easy (dense – most to choose from), 2 medium, 3 hard (sparse). */
export const LEVELS = [1, 2, 3] as const;
export type Level = (typeof LEVELS)[number];
export const isLevel = (value: unknown): value is Level =>
  (LEVELS as readonly unknown[]).includes(value);

export type Card = {
  /** Each line as x, y, x, y … */
  lines: number[][];
  /** How many of the lines each level shows, by level. */
  shown: Record<Level, number>;
};

/** How much line a level has, all together. */
const LENGTH: Record<Level, number> = { 1: 21_000, 2: 15_000, 3: 10_000 };

/** Nothing runs into the card's frame. */
const EDGE = 16;

/** A seeded random number generator (mulberry32). */
export const seeded = (seed: number) => {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
};

type Point = { x: number; y: number; angle: number };

/** The points laid so far, by where they are. */
const field = () => {
  const size = 40;
  const cells = new Map<number, Point[]>();
  const key = (cx: number, cy: number) => cx * 1000 + cy;
  return {
    add: (point: Point) => {
      const at = key(Math.floor(point.x / size), Math.floor(point.y / size));
      const cell = cells.get(at);
      if (cell) cell.push(point);
      else cells.set(at, [point]);
    },
    near: function* (x: number, y: number, radius: number) {
      const reach = Math.ceil(radius / size);
      const cx = Math.floor(x / size);
      const cy = Math.floor(y / size);
      for (let i = cx - reach; i <= cx + reach; i++) {
        for (let j = cy - reach; j <= cy + reach; j++) {
          for (const point of cells.get(key(i, j)) ?? []) {
            const distance = Math.hypot(point.x - x, point.y - y);
            if (distance < radius) yield { point, distance };
          }
        }
      }
    },
  };
};

const inside = (x: number, y: number) =>
  x > EDGE && y > EDGE && x < CARD.width - EDGE && y < CARD.height - EDGE;

export const makeCard = (seed: number): Card => {
  const random = seeded(seed);
  const laid = field();
  const between = (a: number, b: number) => a + random() * (b - a);

  /** Running along beside a line is bad, crossing it is fine. */
  const crowding = (x: number, y: number, angle: number) => {
    let sum = 0;
    for (const { point, distance } of laid.near(x, y, 34)) {
      sum += (1 - distance / 34) * Math.cos(point.angle - angle) ** 2;
    }
    return sum;
  };

  /** The emptiest of some random spots. */
  const emptySpot = () => {
    let best = { x: 0, y: 0, room: -1 };
    for (let i = 0; i < 30; i++) {
      const x = between(EDGE * 2, CARD.width - EDGE * 2);
      const y = between(EDGE * 2, CARD.height - EDGE * 2);
      let room = 160;
      for (const { distance } of laid.near(x, y, 160)) {
        room = Math.min(room, distance);
      }
      if (room > best.room) best = { x, y, room };
    }
    return best;
  };

  /** A line from a spot on, winding, with a corner now and then. */
  const wander = (from: Point, length: number): Point[] => {
    const points: Point[] = [];
    let { x, y, angle } = from;
    let bend = between(-0.06, 0.06);
    for (let i = 0; i < length / STEP; i++) {
      bend = Math.max(
        -0.2,
        Math.min(0.2, bend * 0.95 + between(-0.035, 0.035))
      );
      if (random() < 0.022) {
        // A corner, sharp or a right angle – roofs, ears, tails.
        angle += (random() < 0.5 ? -1 : 1) * between(1, 2.1);
        bend = between(-0.03, 0.03);
      }
      let best = { turn: 0, cost: Number.POSITIVE_INFINITY };
      for (const turn of [0, -0.16, 0.16]) {
        const ahead = angle + bend + turn * 2;
        const cost =
          crowding(
            x + Math.cos(ahead) * STEP * 3,
            y + Math.sin(ahead) * STEP * 3,
            ahead
          ) +
          Math.abs(turn) * 2;
        if (cost < best.cost) best = { turn, cost };
      }
      angle += bend + best.turn;
      x += Math.cos(angle) * STEP;
      y += Math.sin(angle) * STEP;
      if (!inside(x, y)) break;
      points.push({ x, y, angle });
    }
    return points;
  };

  /** A closed, slightly dented round – wheels, heads, suns, eyes. */
  const blob = (at: { x: number; y: number }): Point[] => {
    const radius = between(22, 90);
    const squeeze = between(0.65, 1);
    const tilt = between(0, Math.PI);
    const dent = between(0, 0.12);
    const phase = between(0, 6);
    const count = Math.max(12, Math.round((2 * Math.PI * radius) / STEP));
    const points = Array.from({ length: count + 1 }, (_, i) => {
      const t = (i / count) * 2 * Math.PI;
      const r = radius * (1 + dent * Math.cos(3 * t + phase));
      const u = Math.cos(t) * r;
      const v = Math.sin(t) * r * squeeze;
      return {
        x: at.x + u * Math.cos(tilt) - v * Math.sin(tilt),
        y: at.y + u * Math.sin(tilt) + v * Math.cos(tilt),
        angle: t + tilt + Math.PI / 2,
      };
    });
    return points.every(({ x, y }) => inside(x, y)) ? points : [];
  };

  const lines: number[][] = [];
  const shown: Record<Level, number> = { 1: 0, 2: 0, 3: 0 };
  let total = 0;
  for (let tries = 0; total < LENGTH[1] && tries < 600; tries++) {
    const spot = emptySpot();
    let points: Point[];
    if (random() < 0.28) {
      points = blob(spot);
    } else {
      // Both ways from the spot, so a line doesn't begin in the open.
      const angle = between(0, 2 * Math.PI);
      const start = { ...spot, angle };
      const back = wander(
        { ...start, angle: angle + Math.PI },
        between(150, 800)
      ).reverse();
      points = [...back, start, ...wander(start, between(150, 800))];
    }
    if (points.length < 10) continue;
    for (const point of points) laid.add(point);
    lines.push(points.flatMap(({ x, y }) => [Math.round(x), Math.round(y)]));
    total += (points.length - 1) * STEP;
    for (const level of LEVELS) {
      if (!shown[level] && total >= LENGTH[level]) shown[level] = lines.length;
    }
  }
  for (const level of LEVELS) shown[level] ||= lines.length;
  return { lines, shown };
};
