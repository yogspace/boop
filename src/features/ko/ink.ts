import type { Card, Level } from "./card";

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
const MOST = 4000;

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

const at = (line: number[], i: number) => `${line[i * 2]} ${line[i * 2 + 1]}`;

/** The card's dots at a level, as one path of points (round line ends). */
export const dotsPath = (card: Card, level: Level): string => {
  let d = "";
  for (const line of card.lines.slice(0, card.shown[level])) {
    for (let i = 0; i < line.length / 2; i += 2) d += `M${at(line, i)}h.01`;
  }
  return d;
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

const CELL = 32;

/** A card's pieces at a level, ready to be found by where they are. */
export const penFor = (card: Card, level: Level) => {
  const cells = new Map<string, Piece[]>();
  const starts = offsets(card);
  card.lines.slice(0, card.shown[level]).forEach((line, n) => {
    for (let i = 0; i < line.length / 2 - 1; i++) {
      const [ax, ay, bx, by] = line.slice(i * 2, i * 2 + 4);
      const length = Math.hypot(bx - ax, by - ay) || 1;
      const piece: Piece = {
        id: starts[n] + i,
        line: n,
        x: (ax + bx) / 2,
        y: (ay + by) / 2,
        dx: (bx - ax) / length,
        dy: (by - ay) / length,
      };
      const key = `${Math.floor(piece.x / CELL)},${Math.floor(piece.y / CELL)}`;
      const cell = cells.get(key);
      if (cell) cell.push(piece);
      else cells.set(key, [piece]);
    }
  });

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
     * The pen moved: inks the line that runs its way and is closest – not
     * the ones it only crosses. Prefers the line it is on, and closes small
     * gaps on it. Returns the piece it is on now, for the next move.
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
        let best: Piece | null = null;
        let least = radius;
        for (const { piece, distance } of near(x, y, radius)) {
          const across = 1 - Math.abs(piece.dx * ux + piece.dy * uy);
          const same = last !== null && Math.abs(piece.id - last) <= 4;
          const cost = distance + across * radius * 1.2 - (same ? 5 : 0);
          if (cost < least) {
            best = piece;
            least = cost;
          }
        }
        if (!best) return;
        const id = (best as Piece).id;
        ink.add(id);
        if (last !== null && Math.abs(id - last) <= 5) {
          const { line } = best as Piece;
          for (let i = Math.min(id, last); i < Math.max(id, last); i++) {
            if (i >= starts[line] && i < starts[line + 1]) ink.add(i);
          }
        }
        last = id;
      });
      return last;
    },
    /** A tap: the closest piece, whichever way it runs. */
    dot: (ink: Set<number>, { x, y }: Spot, radius: number) => {
      const [closest] = near(x, y, radius).sort(
        (a, b) => a.distance - b.distance
      );
      if (closest) ink.add(closest.piece.id);
    },
    /** The eraser: takes whatever is under it. */
    erase: (ink: Set<number>, from: Spot, to: Spot, radius: number) =>
      along(from, to, (x, y) => {
        for (const { piece } of near(x, y, radius)) ink.delete(piece.id);
      }),
  };
};
