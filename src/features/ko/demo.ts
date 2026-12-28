import { CARD, type Card, makeCard, STEP } from "./card";
import { dotsPath, inkPath, offsets } from "./ink";

/**
 * A card with something found in it, for the hub and shared links: a fish.
 * As in the game, it is only parts of longer lines, which run on beyond it.
 * Worked out on the server only.
 */
type Spot = [number, number];

/** A line, and which of its pieces are drawn on. */
type Found = { line: number[]; from: number; to: number };

/** Smoothly through some spots, drawn on from one of them to another. */
const through = (spots: Spot[], first: number, last: number): Found => {
  const line = [...spots[0]];
  let from = 0;
  let to = 0;
  let [px, py] = spots[0];
  for (let i = 0; i < spots.length - 1; i++) {
    if (i === first) from = line.length / 2 - 1;
    const [a, b, c, d] = [-1, 0, 1, 2].map(
      (n) => spots[Math.min(spots.length - 1, Math.max(0, i + n))]
    );
    for (let t = 0; t <= 1; t += 0.005) {
      // Catmull-Rom.
      const [x, y] = [0, 1].map(
        (n) =>
          0.5 *
          (2 * b[n] +
            (c[n] - a[n]) * t +
            (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t ** 2 +
            (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3)
      );
      if (Math.hypot(x - px, y - py) < STEP) continue;
      line.push(Math.round(x), Math.round(y));
      [px, py] = [x, y];
    }
    if (i + 1 === last) to = line.length / 2 - 1;
  }
  return { line, from, to };
};

/** A closed round, drawn on all the way. */
const round = (x: number, y: number, radius: number): Found => {
  const count = Math.round((2 * Math.PI * radius) / STEP);
  const line = Array.from({ length: count + 1 }, (_, i) => {
    const a = (i / count) * 2 * Math.PI;
    return [
      Math.round(x + radius * Math.cos(a)),
      Math.round(y + radius * Math.sin(a)),
    ];
  }).flat();
  return { line, from: 0, to: count };
};

const TAIL: Spot = [214, 360];
const NOSE: Spot = [690, 352];

const FISH: Found[] = [
  // The back: up from the lower fin to the nose, and on.
  through(
    [
      [20, 612],
      [92, 490],
      TAIL,
      [330, 248],
      [470, 206],
      [606, 250],
      NOSE,
      [770, 480],
      [860, 556],
      [942, 540],
    ],
    1,
    6
  ),
  // The belly, the other way round.
  through(
    [
      [18, 96],
      [92, 230],
      TAIL,
      [330, 470],
      [470, 512],
      [606, 462],
      NOSE,
      [762, 228],
      [866, 176],
      [940, 60],
    ],
    1,
    6
  ),
  // The end of the tail.
  through(
    [
      [190, 20],
      [146, 120],
      [92, 230],
      [132, 360],
      [92, 490],
      [140, 600],
      [120, 702],
    ],
    2,
    4
  ),
  // Where the head begins.
  through(
    [
      [650, 20],
      [622, 116],
      [556, 224],
      [520, 358],
      [556, 490],
      [530, 600],
      [590, 702],
    ],
    2,
    4
  ),
  // A fin.
  through(
    [
      [250, 20],
      [276, 190],
      [322, 340],
      [386, 398],
      [444, 336],
      [452, 180],
      [410, 20],
    ],
    2,
    4
  ),
  // The eye and two bubbles.
  round(608, 322, 17),
  round(752, 142, 20),
  round(806, 72, 30),
];

/** A card's lines run on beyond it: only the bits well within its edges. */
const cut = (line: number[]): number[][] => {
  const edge = 16;
  const bits: number[][] = [[]];
  for (let i = 0; i < line.length; i += 2) {
    const [x, y] = [line[i], line[i + 1]];
    const within =
      x > edge && y > edge && x < CARD.width - edge && y < CARD.height - edge;
    if (within) bits.at(-1)?.push(x, y);
    else if (bits.at(-1)?.length) bits.push([]);
  }
  return bits.filter((bit) => bit.length > 2);
};

export const demo = () => {
  const { lines, shown } = makeCard(20);
  const others = lines.slice(0, Math.round(shown[3] * 0.45)).flatMap(cut);
  const all = [...FISH.map(({ line }) => line), ...others];
  const card: Card = {
    lines: all,
    shown: { 1: all.length, 2: all.length, 3: all.length },
  };
  const starts = offsets(card);
  const ink = new Set(
    FISH.flatMap(({ from, to }, n) =>
      Array.from({ length: to - from }, (_, i) => starts[n] + from + i)
    )
  );
  return { ...CARD, dots: dotsPath(card, 1), ink: inkPath(card, 1, ink) };
};
