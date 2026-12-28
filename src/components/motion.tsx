"use client";

import { domMax, LazyMotion, MotionConfig } from "motion/react";
import type { ReactNode } from "react";

/**
 * Motion (motion.dev) for what comes and goes: a phase of a game, a player, a
 * drawing. Plain CSS stays for the small things (hover, the boiling
 * lines, a pulsing dot).
 *
 * Only `m.*` components, never `motion.*`: `LazyMotion` brings the features
 * once, and `strict` makes a stray `motion.*` throw. `domMax`, not the
 * smaller `domAnimation`: that one has no layout animations (`layout`,
 * `layoutId` – the languages' underline, components/locale-switch.tsx).
 * Whoever asked for less motion gets none of the transforms – opacity still
 * fades.
 */
export const MotionProvider = ({ children }: { children: ReactNode }) => (
  <LazyMotion features={domMax} strict>
    <MotionConfig reducedMotion="user">{children}</MotionConfig>
  </LazyMotion>
);

/**
 * Boop's springs. `soft`: things that lie down (a sheet, a note). `bouncy`:
 * things that land (a word, a face), a touch past the mark, then back.
 */
export const SPRING = {
  soft: { type: "spring", stiffness: 420, damping: 36, mass: 0.9 },
  bouncy: { type: "spring", stiffness: 520, damping: 24 },
} as const;

/** Pops up, and shrinks away again – inside an `AnimatePresence`. */
export const POP = {
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.7, transition: { duration: 0.14 } },
  initial: { opacity: 0, scale: 0.7 },
  transition: SPRING.bouncy,
} as const;

/** The same in a row whose other things make room, and close it again. */
export const SWELL = {
  animate: { opacity: 1, scale: 1, width: "auto" },
  exit: { opacity: 0, scale: 0.5, width: 0 },
  initial: { opacity: 0, scale: 0.5, width: 0 },
  transition: SPRING.soft,
} as const;
