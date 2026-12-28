import { CARD, type Card, makeCard, STEP } from "./card";
import { dotsPath, inkPath, offsets } from "./ink";

/**
 * A card with something in it, for the hub and shared links: a fish, its
 * lines hidden among a real card's. Worked out on the server only.
 */
const sampled = (length: number, at: (t: number) => [number, number]) => {
  const count = Math.round(length / STEP);
  return Array.from({ length: count + 1 }, (_, i) => at(i / count)).flatMap(
    ([x, y]) => [Math.round(x), Math.round(y)]
  );
};

const TAU = 2 * Math.PI;

const FISH = [
  // The body: a drop, its tip at the tail.
  sampled(1180, (t) => {
    const a = t * TAU;
    return [
      450 - 225 * Math.cos(a),
      360 - 150 * Math.sin(a) * Math.sin(a / 2) ** 0.6,
    ];
  }),
  // The tail.
  sampled(560, (t) => {
    const corners: [number, number][] = [
      [222, 360],
      [92, 236],
      [128, 360],
      [92, 484],
      [222, 360],
    ];
    const n = Math.min(3, Math.floor(t * 4));
    const f = t * 4 - n;
    const [a, b] = [corners[n], corners[n + 1]];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  }),
  // The eye, the gill, a fin, two bubbles.
  sampled(100, (t) => [
    590 + 16 * Math.cos(t * TAU),
    322 + 16 * Math.sin(t * TAU),
  ]),
  sampled(170, (t) => [520 - 34 * Math.sin(t * Math.PI), 290 + 140 * t]),
  sampled(150, (t) => [330 + 110 * t, 372 + 46 * Math.sin(t * Math.PI)]),
  sampled(140, (t) => [
    752 + 22 * Math.cos(t * TAU),
    276 + 22 * Math.sin(t * TAU),
  ]),
  sampled(200, (t) => [
    800 + 32 * Math.cos(t * TAU),
    184 + 32 * Math.sin(t * TAU),
  ]),
];

export const demo = () => {
  const { lines, shown } = makeCard(20);
  // Among the others – but fewer of those, so the fish has some air.
  const others = lines.slice(0, Math.round(shown[3] * 0.8));
  const all = [...FISH, ...others];
  const card: Card = {
    lines: all,
    shown: { 1: all.length, 2: all.length, 3: all.length },
  };
  const pieces = offsets(card)[FISH.length];
  return {
    ...CARD,
    dots: dotsPath(card, 1),
    ink: inkPath(card, 1, new Set(Array.from({ length: pieces }, (_, i) => i))),
  };
};
