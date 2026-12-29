import type { SVGProps } from "react";

/**
 * Marker doodles that decorate the pages – underlines, circles around
 * things, arrows, stars, little marks, and a bit of Boop's own world: the
 * ticks around a fresh print.
 *
 * All line art in `currentColor` with round ends, a little wobbly on
 * purpose, and hidden from screen readers – decoration, never the only way
 * something is said. Size and color them with classes (`h-6 w-6 text-ink`);
 * add `boil` (styles.css) to let one's line simmer. Each picture (viewBox)
 * holds its whole line, the marker's width included – an <svg> cuts at its
 * edges.
 */

type Props = SVGProps<SVGSVGElement>;

const base = (props: Props) => ({
  fill: "none",
  stroke: "currentColor",
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  ...props,
});

/**
 * For the ones that stretch over whatever they mark (a word, a box): the
 * picture fills its box, the line keeps its width – `strokeWidth` is then
 * in pixels.
 */
const STRETCH = { preserveAspectRatio: "none" } as const;
const LINE = { vectorEffect: "non-scaling-stroke" } as const;

// ── Under, around and behind things ─────────────────────────────────────────

/**
 * A wavy underline. Its picture holds the whole line, with the marker's width
 * (y 1.75–16.25) – 8 : 1, as it is used (`h-3 w-24`).
 */
export const Squiggle = (props: Props) => (
  <svg
    aria-hidden="true"
    viewBox="0 1.5 120 15"
    {...base({ strokeWidth: 4, ...props })}
  >
    <path d="M3 9c9-7 15-7 21 0s13 7 20 0 14-7 21 0 13 7 20 0 14-7 21 0 7 3 11 1" />
  </svg>
);

/** A quick underline, there and back – stretches under its word. */
export const Underline = (props: Props) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 120 14"
    {...STRETCH}
    {...base({ strokeWidth: 3.5, ...props })}
  >
    <path d="M3 5.5C34 2.5 78 2 117 4.5C88 5.5 52 7.5 22 11.5" {...LINE} />
  </svg>
);

/** A scribbled circle around something – stretches round its box. */
export const Circle = (props: Props) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 120 60"
    {...STRETCH}
    {...base({ strokeWidth: 3.5, ...props })}
  >
    <path
      d="M70 6C40 3 8 12 6 30c-2 17 30 25 58 24 28-1 52-10 50-26C112 12 88 5 62 7c-14 1-26 4-36 9"
      {...LINE}
    />
  </svg>
);

// ── Pointing ────────────────────────────────────────────────────────────────

/** A loopy arrow pointing right and down. */
export const Arrow = (props: Props) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 80 60"
    {...base({ strokeWidth: 3, ...props })}
  >
    <path d="M4 10c18-6 34-2 38 10 3 9-6 13-10 7-4-7 6-14 18-9 10 4 16 14 18 26" />
    <path d="M60 36l8 9 6-11" />
  </svg>
);

/** A short arrow to the right. */
export const ArrowRight = (props: Props) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    {...base({ strokeWidth: 2.6, ...props })}
  >
    <path d="M4 12.4C9.2 11.6 14.4 12.6 19.6 11.9" />
    <path d="M14.2 6.6C16.2 8.6 18 10.2 20.2 11.9C18 13.6 16.2 15.6 14.6 17.8" />
  </svg>
);

/** A short arrow to the left. */
export const ArrowLeft = (props: Props) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    {...base({ strokeWidth: 2.6, ...props })}
  >
    <path d="M20 12.4C14.8 11.6 9.6 12.6 4.4 11.9" />
    <path d="M9.8 6.6C7.8 8.6 6 10.2 3.8 11.9C6 13.6 7.8 15.6 9.4 17.8" />
  </svg>
);

// ── Little marks ────────────────────────────────────────────────────────────

/** A four-point sparkle, filled. */
export const Sparkle = (props: Props) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    {...base({ strokeWidth: 2.2, ...props })}
  >
    <path
      d="M12 2.5c.6 5.3 3.2 8.4 9.5 9.5-6.3 1.1-8.9 4.2-9.5 9.5-.6-5.3-3.2-8.4-9.5-9.5 6.3-1.1 8.9-4.2 9.5-9.5Z"
      fill="currentColor"
    />
  </svg>
);

/** A five-point star, outlined – a bit lopsided. */
export const Star = (props: Props) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    {...base({ strokeWidth: 2.2, ...props })}
  >
    <path
      d="M12.2 2.8L14.9 8.7L21.4 9.6L16.6 14.1L17.9 20.8L12 17.5L6.2 20.9L7.5 14.2L2.6 9.8L9.2 8.8Z"
      fill="var(--color-card)"
    />
  </svg>
);

/** A filled marker dot – not quite round. */
export const Dot = (props: Props) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    {...base({ strokeWidth: 1, ...props })}
  >
    <path
      d="M12.2 3.4C17.3 3.2 20.9 7 20.6 12.1C20.3 17 16.8 20.7 11.8 20.6C6.9 20.5 3.3 16.9 3.4 11.9C3.5 7.2 7.3 3.6 12.2 3.4Z"
      fill="currentColor"
    />
  </svg>
);

/** A tick – done, yes. */
export const Check = (props: Props) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    {...base({ strokeWidth: 2.8, ...props })}
  >
    <path d="M4.5 12.6C6.6 14.4 8.2 16.4 9.6 18.9C12.4 13.2 15.8 8.6 20 5.2" />
  </svg>
);

/** A cross – close, no. */
export const Cross = (props: Props) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    {...base({ strokeWidth: 2.8, ...props })}
  >
    <path d="M6 5.8C9.8 9.6 13.8 13.8 18.4 18.4M18.2 5.6C14.2 9.4 10 13.6 5.6 18.4" />
  </svg>
);

/** Out of the door – leave. */
export const Leave = (props: Props) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    {...base({ strokeWidth: 2.4, ...props })}
  >
    <path d="M13.6 7.2C13.5 6 13.7 4.9 13.4 3.8C10.4 3.5 7.2 3.6 4.1 3.9C3.7 9.2 3.8 14.8 4.2 20.1C7.2 20.5 10.4 20.4 13.5 20.1C13.7 19 13.5 17.9 13.6 16.8" />
    <path d="M9.4 12.1C12.9 11.8 16.6 12.2 20.4 11.9M16.9 8.2C18 9.6 19.2 10.8 20.6 11.9C19.3 13.1 18.1 14.4 17 15.8" />
  </svg>
);

/** A plus – add one. */
export const Plus = (props: Props) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    {...base({ strokeWidth: 2.8, ...props })}
  >
    <path d="M12.1 4.6C11.7 9.4 12.3 14.6 11.9 19.4M4.6 12.2C9.4 11.7 14.6 12.4 19.4 11.9" />
  </svg>
);

/** An exclamation mark – watch out. */
export const Bang = (props: Props) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    {...base({ strokeWidth: 3, ...props })}
  >
    <path d="M12 4.4C12.3 7.8 11.8 11.2 12 14.4M12 19.3L12.05 19.4" />
  </svg>
);

/** An envelope – sent by mail. */
export const Mail = (props: Props) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    {...base({ strokeWidth: 2.2, ...props })}
  >
    <path d="M3.6 6.9C9.2 6.3 14.8 6.4 20.4 6.7C20.8 10.2 20.7 13.9 20.5 17.5C14.9 17.9 9.2 17.8 3.7 17.5C3.3 13.9 3.3 10.3 3.6 6.9Z" />
    <path d="M4.4 7.6C7 9.8 9.6 11.7 12 13.5C14.6 11.6 17.1 9.6 19.7 7.5" />
  </svg>
);

// ── Tools ───────────────────────────────────────────────────────────────────

/** A pencil – draw. */
export const Pencil = (props: Props) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    {...base({ strokeWidth: 2.4, ...props })}
  >
    <path d="M4.8 19.3L6.1 14.6L15.9 4.8C16.9 3.9 18.3 4 19.2 4.9C20.1 5.8 20.1 7.1 19.2 8.1L9.4 17.9L4.8 19.3Z" />
    <path d="M13.8 7L17 10.2" />
  </svg>
);

/** An eraser. */
export const Eraser = (props: Props) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    {...base({ strokeWidth: 2.4, ...props })}
  >
    <path d="M9 19.3L4.4 14.7C3.6 13.9 3.6 13 4.4 12.2L12.3 4.4C13.1 3.7 14.1 3.7 14.8 4.4L19.6 9.2C20.4 10 20.4 10.9 19.6 11.7L12.1 19.3Z" />
    <path d="M8.3 8.4L15.6 15.7M12.1 19.3C14.9 19.2 17.6 19.4 20.3 19.3" />
  </svg>
);

/** An arrow back – undo. */
export const Undo = (props: Props) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    {...base({ strokeWidth: 2.4, ...props })}
  >
    <path d="M8.5 4.8C6.9 6.2 5.4 7.6 4 9.2C5.5 10.7 7 12.1 8.7 13.4" />
    <path d="M4.4 9.2C9 8.9 14.5 8.2 17.6 10.6C20.6 12.9 19.9 17.6 16.4 18.8C14.4 19.5 12.2 19.2 10.1 19.3" />
  </svg>
);

/** Round it goes, clockwise … */
export const TurnRight = (props: Props) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    {...base({ strokeWidth: 2.4, ...props })}
  >
    <path d="M19.7 13.6C19 17.1 16 19.6 12.2 19.7C8 19.8 4.6 16.6 4.4 12.4C4.2 8.1 7.3 4.7 11.6 4.3C14.7 4 17.6 5.4 19.2 8.3" />
    <path d="M19.9 3.7C20 5.3 19.8 6.9 19.5 8.5C17.9 8.6 16.4 8.4 14.8 8.1" />
  </svg>
);

/** … and the other way round. */
export const TurnLeft = (props: Props) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    {...base({ strokeWidth: 2.4, ...props })}
  >
    <path d="M4.3 13.4C5 17 8.1 19.7 11.9 19.6C16.1 19.5 19.5 16.4 19.6 12.2C19.7 8 16.6 4.6 12.4 4.3C9.3 4.1 6.4 5.5 4.8 8.2" />
    <path d="M4.2 3.6C4 5.2 4.2 6.8 4.5 8.4C6.1 8.6 7.7 8.4 9.2 8" />
  </svg>
);

/** A bin – all of it goes. */
export const Trash = (props: Props) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    {...base({ strokeWidth: 2.2, ...props })}
  >
    <path d="M4.4 6.7C9.4 6.3 14.6 6.3 19.7 6.6M9.2 6.3C9.1 4.4 9.6 3.8 11.2 3.7C13.9 3.6 15 3.9 14.9 6.3" />
    <path d="M6.2 6.9C6.5 11.3 6.7 15.6 7.3 20C10.4 20.4 13.7 20.4 16.8 20C17.4 15.6 17.6 11.2 17.9 6.9M10.2 10.6C10.2 12.7 10.3 14.6 10.5 16.5M13.9 10.6C13.9 12.7 13.8 14.6 13.6 16.5" />
  </svg>
);

/** A magnifier with a plus – closer. */
export const ZoomIn = (props: Props) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    {...base({ strokeWidth: 2.2, ...props })}
  >
    <path d="M10.4 3.9C14.2 3.8 17 6.7 16.9 10.4C16.8 14.1 14 16.9 10.3 16.8C6.6 16.7 3.9 13.9 4 10.2C4.1 6.6 6.8 4 10.4 3.9ZM15.3 15.3C16.9 16.8 18.5 18.5 20.2 20.2" />
    <path d="M10.5 7.7C10.4 9.5 10.5 11.3 10.4 13.1M7.7 10.5C9.6 10.3 11.4 10.5 13.2 10.4" />
  </svg>
);

/** A magnifier with a minus – further away. */
export const ZoomOut = (props: Props) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    {...base({ strokeWidth: 2.2, ...props })}
  >
    <path d="M10.4 3.9C14.2 3.8 17 6.7 16.9 10.4C16.8 14.1 14 16.9 10.3 16.8C6.6 16.7 3.9 13.9 4 10.2C4.1 6.6 6.8 4 10.4 3.9ZM15.3 15.3C16.9 16.8 18.5 18.5 20.2 20.2" />
    <path d="M7.7 10.5C9.6 10.3 11.4 10.5 13.2 10.4" />
  </svg>
);

/** A gear: what can be set. */
export const Gear = (props: Props) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    {...base({ strokeWidth: 2.2, ...props })}
  >
    <path d="M10 5.5L10.1 2.4L13.6 2.5L13.8 5.6L15.3 6.2L17.3 4.1L19.9 6.6L17.8 8.6L18.8 10.3L21.6 10.3L21.7 13.4L18.8 13.8L17.9 15.2L19.7 17.7L17.4 19.7L15.5 18L14 18.6L13.8 21.3L10.4 21.6L10.2 18.6L8.7 18L6.2 20L4.2 17.4L5.9 15.3L5.3 14L2.2 13.9L2.6 10.2L5.5 10.2L6.2 8.7L4 6.3L6.3 4.1L8.6 5.9Z" />
    <path d="M12.1 9.2C13.8 9.1 15 10.4 14.9 12.1C14.8 13.8 13.6 14.9 11.9 14.8C10.2 14.7 9.1 13.5 9.2 11.8C9.3 10.2 10.4 9.3 12.1 9.2Z" />
  </svg>
);

/** Two people: the team. */
export const People = (props: Props) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    {...base({ strokeWidth: 2.3, ...props })}
  >
    <path d="M8.9 3.9C11 3.8 12.5 5.4 12.4 7.5C12.3 9.6 10.8 11 8.8 10.9C6.8 10.8 5.4 9.3 5.5 7.3C5.6 5.4 7 4 8.9 3.9Z" />
    <path d="M2.2 20.1C2.3 16.4 4.6 14.1 8.7 14C12.9 13.9 15.4 16.2 15.6 20" />
    <path d="M15.7 4.3C17.6 4.3 18.8 5.7 18.7 7.6C18.6 9.4 17.4 10.6 15.8 10.6" />
    <path d="M17.8 14.3C20.2 14.9 21.7 16.8 21.8 19.8" />
  </svg>
);

/** A speech bubble with three dots: the chat. */
export const Speech = (props: Props) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    {...base({ strokeWidth: 2.3, ...props })}
  >
    <path d="M12.2 4.2C17 4.1 20.8 6.8 20.8 10.9C20.8 15 17.2 17.6 12.4 17.6C11.4 17.6 10.4 17.5 9.5 17.3C8.2 18.8 6.5 19.7 4.4 20C5.4 18.7 5.9 17.4 5.9 15.9C4.2 14.7 3.2 13 3.2 11C3.2 6.9 7.3 4.3 12.2 4.2Z" />
    <path d="M8.2 11L8.25 11.05M12.1 10.8L12.15 10.85M15.9 11L15.95 11.05" />
  </svg>
);

/** Pointing down: fold it away. */
export const Down = (props: Props) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    {...base({ strokeWidth: 3, ...props })}
  >
    <path d="M5.2 9.2C7.6 11.2 9.9 13.4 12.1 15.9C14.2 13.4 16.4 11.3 18.9 9.1" />
  </svg>
);

/** Two bars: a break. */
export const Pause = (props: Props) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    {...base({ strokeWidth: 3, ...props })}
  >
    <path d="M8.4 4.8C8.1 9.6 8.5 14.5 8.2 19.3M15.8 4.7C15.5 9.5 15.9 14.4 15.6 19.4" />
  </svg>
);

/** Arrows all ways – move around. */
export const Move = (props: Props) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    {...base({ strokeWidth: 2.2, ...props })}
  >
    <path d="M12.1 3.8C11.9 9.2 12.2 14.8 11.9 20.2M3.8 12.1C9.2 11.8 14.8 12.2 20.2 11.9" />
    <path d="M9.5 6.2L12.1 3.7L14.5 6.1M9.5 17.9L11.9 20.3L14.5 17.8M6.2 9.5L3.7 12.1L6.1 14.5M17.9 9.5L20.3 11.9L17.8 14.5" />
  </svg>
);

// ── Boop's own world ────────────────────────────────────────────────────────

/** The ticks around a fresh print – boop! Fanned upwards. */
export const Ticks = (props: Props) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 40 24"
    {...base({ strokeWidth: 2.8, ...props })}
  >
    <path d="M6 20L2.5 12.5M14 14.5L12.6 5.5M26 14.5L27.6 5.5M34 20L37.5 12.6" />
  </svg>
);
