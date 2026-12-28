"use client";

import { AnimatePresence, m } from "motion/react";
import { useMemo } from "react";
import { SPRING } from "@/components/motion";
import { cn } from "@/lib/cn";
import { CARD, type Card, type Level } from "../card";
import { lineDots } from "../ink";
import { CUT, Paper, useCard } from "./sheet";

/** Between one line and the next as they come and go (ms). */
const STAGGER = 9;

/**
 * Every line by itself: a new card's come one after the other, and so do
 * those the density adds or takes away.
 */
const Lines = ({ card, level }: { card: Card; level: Level }) => {
  const dots = useMemo(() => lineDots(card), [card]);
  const shown = card.shown[level];
  return (
    <g
      className="stroke-[#a3a39e]"
      fill="none"
      strokeLinecap="round"
      strokeWidth={5.5}
    >
      {dots.map((d, i) => (
        <path
          className="animate-appear transition-opacity duration-300"
          d={d}
          key={d}
          style={{
            opacity: i < shown ? 1 : 0,
            animationDelay: `${i * STAGGER}ms`,
            transitionDelay: `${(i % 20) * STAGGER}ms`,
          }}
        />
      ))}
    </g>
  );
};

/** One's own card. Swapped, it is thrown off and the new one dealt. */
export const DealtCard = ({
  seed,
  level,
  label,
  className,
}: {
  seed: number;
  level: Level;
  label: string;
  className?: string;
}) => {
  const card = useCard(seed);
  return (
    <div className="relative">
      <AnimatePresence initial={false} mode="popLayout">
        <m.div
          animate={{ opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 }}
          className="w-full"
          exit={{ opacity: 0, x: -140, y: 50, rotate: -16, scale: 0.9 }}
          initial={{ opacity: 0, x: 24, y: -90, rotate: 9, scale: 0.94 }}
          key={seed}
          transition={SPRING.soft}
        >
          <Paper className={className}>
            <svg
              aria-label={label}
              className={cn("h-full w-full", CUT)}
              role="img"
              viewBox={`0 0 ${CARD.width} ${CARD.height}`}
            >
              {card && <Lines card={card} level={level} />}
            </svg>
          </Paper>
        </m.div>
      </AnimatePresence>
    </div>
  );
};
