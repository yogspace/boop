import { CARD, type Card, type Level, turned } from "./card";

/**
 * What is drawn on a card: which of its lines' pieces are inked. A piece is
 * the bit between two neighboring points, numbered through all lines – so a
 * drawing can't leave the lines, however it is sent. Client-safe.
 */
export type Ink = ReadonlySet<number>;

/** Where each line's pieces begin – and, last, how many there are. */
export const offsets = (card: Card): number[] => {
  const starts = [0];
  for (const line of card.lines) {
    starts.push((starts.at(-1) as number) + line.length / 2 - 1);
  }
  return starts;
};

/** For sending: runs of pieces, as first, count, first, count … */
export const packInk = (ink: Ink): number[] => {
  const runs: number[] = [];
  let last = -2;
  for (const piece of [...ink].sort((a, b) => a - b)) {
    if (piece === last + 1) runs[runs.length - 1]++;
    else runs.push(piece, 1);
    last = piece;
  }
  return runs;
};

export const unpackInk = (runs: readonly number[]): Set<number> => {
  const ink = new Set<number>();
  for (let i = 0; i + 1 < runs.length; i += 2) {
    for (let j = 0; j < runs[i + 1]; j++) ink.add(runs[i] + j);
  }
  return ink;
};

/** No card has more pieces. */
const MOST = 8000;

/** Runs as a browser sent them – null for anything that isn't. */
export const readInk = (value: unknown): number[] | null => {
  if (!Array.isArray(value) || value.length % 2 || value.length > MOST) {
    return null;
  }
  let end = 0;
  for (let i = 0; i < value.length; i += 2) {
    const [first, count] = [value[i], value[i + 1]];
    if (!Number.isInteger(first) || !Number.isInteger(count)) return null;
    if (first < end || count < 1 || first + count > MOST) return null;
    end = first + count;
  }
  return value as number[];
};

/** What all paint together on one card: each piece's color. */
export type Paint = ReadonlyMap<number, number>;

/** For sending: runs of pieces in one color, as first, count, color … */
export const packPaint = (paint: Paint): number[] => {
  const runs: number[] = [];
  let last = -2;
  for (const [piece, color] of [...paint].sort(([a], [b]) => a - b)) {
    if (piece === last + 1 && runs.at(-1) === color) runs[runs.length - 2]++;
    else runs.push(piece, 1, color);
    last = piece;
  }
  return runs;
};

export const unpackPaint = (runs: readonly number[]): Map<number, number> => {
  const paint = new Map<number, number>();
  for (let i = 0; i + 2 < runs.length; i += 3) {
    for (let j = 0; j < runs[i + 1]; j++) paint.set(runs[i] + j, runs[i + 2]);
  }
  return paint;
};

const at = (line: number[], i: number) => `${line[i * 2]} ${line[i * 2 + 1]}`;

/** Each line's dots as a path of points (round line ends). */
export const lineDots = (card: Card): string[] =>
  card.lines.map((line) => {
    let d = "";
    for (let i = 0; i < line.length / 2; i += 2) d += `M${at(line, i)}h.01`;
    return d;
  });

/** The card's dots at a level, as one path of points (round line ends). */
export const dotsPath = (card: Card, level: Level): string => {
  return lineDots(card).slice(0, card.shown[level]).join("");
};

/** The inked pieces the level shows, as one path. */
export const inkPath = (card: Card, level: Level, ink: Ink): string => {
  let d = "";
  let piece = 0;
  for (const line of card.lines.slice(0, card.shown[level])) {
    let down = false;
    for (let i = 0; i < line.length / 2 - 1; i++, piece++) {
      if (!ink.has(piece)) {
        down = false;
        continue;
      }
      d += down ? "" : `M${at(line, i)}`;
      d += `L${at(line, i + 1)}`;
      down = true;
    }
  }
  return d;
};

/**
 * The square around what is drawn on the turned card, as a viewBox. Null for
 * no drawing.
 */
export const inkBox = (
  card: Card,
  level: Level,
  angle: number,
  ink: Ink
): string | null => {
  const turn = turned(angle);
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  let piece = 0;
  for (const line of card.lines.slice(0, card.shown[level])) {
    for (let i = 0; i < line.length / 2 - 1; i++, piece++) {
      if (!ink.has(piece)) continue;
      for (const n of [i, i + 1]) {
        const { x, y } = turn(line[n * 2], line[n * 2 + 1]);
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
    }
  }
  if (left > right) return null;
  // A single dash doesn't get as big as a house.
  const side = Math.max(right - left, bottom - top, 200) + 30;
  const x = (left + right - side) / 2;
  const y = (top + bottom - side) / 2;
  return `${x} ${y} ${side} ${side}`;
};

// ── The pen ─────────────────────────────────────────────────────────────────

type Piece = {
  id: number;
  line: number;
  x: number;
  y: number;
  /** Which way it runs (a unit vector). */
  dx: number;
  dy: number;
};

export type Spot = { x: number; y: number };

/** The pieces to be seen in the frame, with the card turned like this. */
const inFrame = (card: Card, level: Level, angle: number): Piece[] => {
  const turn = turned(angle);
  const found: Piece[] = [];
  let id = 0;
  card.lines.slice(0, card.shown[level]).forEach((line, n) => {
    let from = turn(line[0], line[1]);
    for (let i = 1; i < line.length / 2; i++, id++) {
      const to = turn(line[i * 2], line[i * 2 + 1]);
      const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
      const x = (from.x + to.x) / 2;
      const y = (from.y + to.y) / 2;
      if (x > 0 && y > 0 && x < CARD.width && y < CARD.height) {
        const dx = (to.x - from.x) / length;
        const dy = (to.y - from.y) / length;
        found.push({ id, line: n, x, y, dx, dy });
      }
      from = to;
    }
  });
  return found;
};

/** What is left of a drawing in the frame, with the card turned like this. */
export const seenInk = (
  card: Card,
  level: Level,
  angle: number,
  ink: Ink
): Set<number> =>
  new Set(
    inFrame(card, level, angle).flatMap(({ id }) => (ink.has(id) ? id : []))
  );

const CELL = 32;

/**
 * A card's pieces at a level, ready to be found by where they are with the
 * card turned.
 */
export const penFor = (card: Card, level: Level, angle = 0) => {
  const cells = new Map<string, Piece[]>();
  const starts = offsets(card);
  for (const piece of inFrame(card, level, angle)) {
    const key = `${Math.floor(piece.x / CELL)},${Math.floor(piece.y / CELL)}`;
    const cell = cells.get(key);
    if (cell) cell.push(piece);
    else cells.set(key, [piece]);
  }

  const near = (x: number, y: number, radius: number) => {
    const found: { piece: Piece; distance: number }[] = [];
    const reach = Math.ceil(radius / CELL);
    const cx = Math.floor(x / CELL);
    const cy = Math.floor(y / CELL);
    for (let i = cx - reach; i <= cx + reach; i++) {
      for (let j = cy - reach; j <= cy + reach; j++) {
        for (const piece of cells.get(`${i},${j}`) ?? []) {
          const distance = Math.hypot(piece.x - x, piece.y - y);
          if (distance <= radius) found.push({ piece, distance });
        }
      }
    }
    return found;
  };

  /**
   * The piece meant at a spot: close, and running the way the pen moves
   * (a unit vector; none for a tap). The line it is on holds it; another one
   * has to be nearer and run the same way, so what the pen only passes or
   * crosses stays clean.
   */
  const meant = (
    { x, y }: Spot,
    way: Spot | null,
    radius: number,
    on: number | null
  ): Piece | null => {
    let best: Piece | null = null;
    let least = Number.POSITIVE_INFINITY;
    for (const { piece, distance } of near(x, y, radius)) {
      const same = on !== null && Math.abs(piece.id - on) <= 4;
      const along = way ? Math.abs(piece.dx * way.x + piece.dy * way.y) : 1;
      if (!same && (along < 0.75 || (on !== null && distance > radius * 0.7))) {
        continue;
      }
      const cost = distance + (1 - along) * radius - (same ? radius * 0.5 : 0);
      if (cost < least) {
        best = piece;
        least = cost;
      }
    }
    return best;
  };

  /** Goes from one spot to the other in small steps. */
  const along = (
    from: Spot,
    to: Spot,
    visit: (x: number, y: number) => void
  ) => {
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const steps = Math.max(1, Math.ceil(length / 4));
    for (let i = 1; i <= steps; i++) {
      visit(
        from.x + ((to.x - from.x) * i) / steps,
        from.y + ((to.y - from.y) * i) / steps
      );
    }
  };

  return {
    /**
     * The pen moved: inks the line meant and closes small gaps on it.
     * Returns the piece it is on now, for the next move.
     */
    draw: (
      ink: Set<number>,
      from: Spot,
      to: Spot,
      radius: number,
      on: number | null
    ): number | null => {
      const length = Math.hypot(to.x - from.x, to.y - from.y);
      if (!length) return on;
      const ux = (to.x - from.x) / length;
      const uy = (to.y - from.y) / length;
      let last = on;
      along(from, to, (x, y) => {
        const best = meant({ x, y }, { x: ux, y: uy }, radius, last);
        if (!best) return;
        const { id, line } = best;
        ink.add(id);
        if (last !== null && Math.abs(id - last) <= 5) {
          for (let i = Math.min(id, last); i < Math.max(id, last); i++) {
            if (i >= starts[line] && i < starts[line + 1]) ink.add(i);
          }
        }
        last = id;
      });
      return last;
    },
    /**
     * What a tap would ink, or a stroke begin with: a short bit of the line
     * meant. Shown under a hovering mouse. `way`: how it moves, if it does.
     */
    aim: (at: Spot, way: Spot | null, radius: number): number[] => {
      const piece =
        meant(at, way, radius, null) ?? meant(at, null, radius, null);
      if (!piece) return [];
      return [-1, 0, 1]
        .map((step) => piece.id + step)
        .filter(
          (id) => id >= starts[piece.line] && id < starts[piece.line + 1]
        );
    },
    /** The eraser: takes whatever is under it. */
    erase: (ink: Set<number>, from: Spot, to: Spot, radius: number) =>
      along(from, to, (x, y) => {
        for (const { piece } of near(x, y, radius)) ink.delete(piece.id);
      }),
  };
};
