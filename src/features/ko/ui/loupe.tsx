"use client";

import { type Ref, useImperativeHandle, useRef } from "react";
import { createPortal } from "react-dom";
import { CARD } from "../card";
import type { Spot } from "../ink";

/**
 * A magnifier for fingers, which cover what they draw on: a round window
 * above the finger with the card beneath it twice as big, a cross on the very
 * spot. Moved without a render (`show`); it mirrors the pad's own drawing
 * (`source`, an id), so it is always up to date.
 *
 * Where the top of the screen leaves no room it moves aside, to the side with
 * more room, and stays there until there is room above again.
 */

/** Its width, its distance from the finger and from the screen's edge (px). */
const SIZE = 116;
const ABOVE = 100;
const MARGIN = 8;
const ZOOM = 2;

const clamp = (n: number, low: number, high: number) =>
  Math.min(Math.max(n, low), high);

export type LoupeHandle = {
  /** Over a finger; `at` is where it is on the card, `unit` a pixel there. */
  show: (
    finger: { clientX: number; clientY: number },
    at: Spot,
    unit: number
  ) => void;
  hide: () => void;
};

export const Loupe = ({
  ref,
  source,
}: {
  ref: Ref<LoupeHandle>;
  source: string;
}) => {
  const lens = useRef<HTMLDivElement>(null);
  const view = useRef<SVGSVGElement>(null);
  const aside = useRef(0);

  useImperativeHandle(ref, () => ({
    show: ({ clientX, clientY }, at, unit) => {
      if (!lens.current || !view.current) return;
      const highest = MARGIN + SIZE / 2;
      const above = clientY - ABOVE;
      // 0: enough room above. 1: level with the finger.
      const missing = clamp((highest - above) / ABOVE, 0, 1);
      if (!missing) aside.current = 0;
      else if (!aside.current) {
        aside.current = clientX > window.innerWidth / 2 ? -1 : 1;
      }
      const glide = missing * missing * (3 - 2 * missing);
      const x = clamp(
        clientX + aside.current * glide * ABOVE,
        SIZE / 2 + MARGIN,
        window.innerWidth - SIZE / 2 - MARGIN
      );
      const y = Math.max(above, highest);
      lens.current.style.transform = `translate3d(${x - SIZE / 2}px, ${y - SIZE / 2}px, 0)`;
      lens.current.style.opacity = "1";
      const span = (SIZE / ZOOM) * unit;
      view.current.setAttribute(
        "viewBox",
        `${at.x - span / 2} ${at.y - span / 2} ${span} ${span}`
      );
    },
    hide: () => {
      aside.current = 0;
      if (lens.current) lens.current.style.opacity = "0";
    },
  }));

  return createPortal(
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-60 overflow-hidden rounded-full border-[3px] border-ink bg-card opacity-0 transition-opacity duration-100"
      ref={lens}
      style={{ width: SIZE, height: SIZE }}
    >
      <svg
        aria-hidden="true"
        className="absolute inset-0 h-full w-full"
        ref={view}
        viewBox={`0 0 ${CARD.width} ${CARD.height}`}
      >
        {/* Within the card only: its lines run on beyond it. */}
        <svg aria-hidden="true" height={CARD.height} width={CARD.width}>
          <use href={`#${source}`} />
        </svg>
      </svg>
      <svg
        aria-hidden="true"
        className="absolute inset-0 h-full w-full"
        fill="none"
        strokeLinecap="round"
        viewBox="-50 -50 100 100"
      >
        <path
          d="M0-9v5M0 4v5M-9 0h5M4 0h5"
          stroke="var(--color-card)"
          strokeWidth={4}
        />
        <path
          d="M0-9v5M0 4v5M-9 0h5M4 0h5"
          stroke="var(--color-ink)"
          strokeWidth={1.6}
        />
      </svg>
    </div>,
    document.body
  );
};
