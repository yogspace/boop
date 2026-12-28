"use client";

import { type ReactNode, useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { CARD, type Card, type Level, MIDDLE } from "../card";
import { dotsPath, type Ink, inkPath } from "../ink";

/** Cards fetched on this page – each once. */
const fetched = new Map<number, Promise<Card>>();

const fetchCard = (seed: number): Promise<Card> => {
  const known = fetched.get(seed);
  if (known) return known;
  const load = async (tries: number): Promise<Card> => {
    try {
      const response = await fetch(`/next/ko/cards/${seed}`);
      if (!response.ok) throw new Error(String(response.status));
      return (await response.json()) as Card;
    } catch (error) {
      if (!tries) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1500));
      return load(tries - 1);
    }
  };
  const card = load(4);
  fetched.set(seed, card);
  card.catch(() => fetched.delete(seed));
  return card;
};

/** A card's lines, once they are there. */
export const useCard = (seed: number): Card | null => {
  const [card, setCard] = useState<{ seed: number; card: Card } | null>(null);
  useEffect(() => {
    let current = true;
    fetchCard(seed).then(
      (loaded) => current && setCard({ seed, card: loaded }),
      () => undefined
    );
    return () => {
      current = false;
    };
  }, [seed]);
  return card?.seed === seed ? card.card : null;
};

const NO_INK: Ink = new Set();

/** What makes a path draw itself. */
export const drawing = (delay: number) => ({
  className: "animate-draw",
  pathLength: 1,
  strokeDasharray: "1 1",
  style: { animationDelay: `${delay}ms` },
});

/** The lines run on beyond the card: cut off just inside its frame. */
export const CUT = "[clip-path:inset(5px_round_18px)]";

/** Turns what is on a card around its middle, by degrees. */
export const turnBy = (angle: number) =>
  `rotate(${angle} ${MIDDLE.x} ${MIDDLE.y})`;

/** The dotted lines and what is drawn on them, for inside an <svg>. */
export const CardArt = ({
  card,
  level,
  angle = 0,
  ink = NO_INK,
  color,
  draws,
}: {
  card: Card;
  level: Level;
  angle?: number;
  ink?: Ink;
  color?: string;
  /** The ink is drawn before one's eyes, this long (ms) after. */
  draws?: number;
}) => {
  const dots = useMemo(() => dotsPath(card, level), [card, level]);
  // Not memoized: while drawing, the ink is the same set, changed.
  const drawn = inkPath(card, level, ink);
  return (
    <g
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      transform={turnBy(angle)}
    >
      <path className="stroke-[#a3a39e]" d={dots} strokeWidth={5.5} />
      {drawn && (
        <path
          d={drawn}
          stroke={color ?? "currentColor"}
          strokeWidth={11}
          {...(draws !== undefined && drawing(draws))}
        />
      )}
    </g>
  );
};

/** The card's paper: a scribbled frame in the card's proportions. */
export const Paper = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => (
  <div
    className={cn("scribble w-full rounded-3xl", className)}
    style={{ aspectRatio: `${CARD.width} / ${CARD.height}` }}
  >
    {children}
  </div>
);

/** A card to look at. */
export const Sheet = ({
  seed,
  level,
  angle,
  ink,
  color,
  draws,
  label,
  className,
}: {
  seed: number;
  level: Level;
  angle?: number;
  ink?: Ink;
  color?: string;
  draws?: number;
  label: string;
  className?: string;
}) => {
  const card = useCard(seed);
  return (
    <Paper className={className}>
      <svg
        aria-label={label}
        className={cn("h-full w-full", CUT)}
        role="img"
        viewBox={`0 0 ${CARD.width} ${CARD.height}`}
      >
        {card && (
          <CardArt
            angle={angle}
            card={card}
            color={color}
            draws={draws}
            ink={ink}
            level={level}
          />
        )}
      </svg>
    </Paper>
  );
};
