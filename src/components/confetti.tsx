"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { MARKERS } from "@/features/rooms/colors";

const PIECES = 46;

/** Little marks of a pen, drawn at random. */
const SHAPES = [
  "M3 9C6 3 9 15 12 9S18 3 21 9",
  "M4 12C9 11 15 13 20 11",
  "M12 4C17 4 20 8 19 13C18 18 8 20 5 14C3 9 7 4 12 4Z",
  "M5 5C9 9 14 14 19 19M19 5C14 10 9 14 5 19",
  "M12 3L15 10L21 11L16 15L18 21L12 17L6 21L8 15L3 11L9 10Z",
];

type Piece = {
  left: number;
  delay: number;
  time: number;
  turn: number;
  drift: number;
  size: number;
  color: string;
  shape: string;
};

/**
 * Scribbles raining down once, in the players' colors: the team has won.
 * Rolled in the browser only, as every rain is another one.
 */
export const Confetti = () => {
  const [pieces, setPieces] = useState<Piece[]>([]);
  useEffect(() => {
    const between = (a: number, b: number) => a + Math.random() * (b - a);
    setPieces(
      Array.from({ length: PIECES }, (_, i) => ({
        left: between(0, 100),
        delay: between(0, 1.1),
        time: between(2.2, 4),
        turn: between(-720, 720),
        drift: between(-90, 90),
        size: between(18, 38),
        color: MARKERS[i % MARKERS.length],
        shape: SHAPES[i % SHAPES.length],
      }))
    );
    const timer = setTimeout(() => setPieces([]), 5500);
    return () => clearTimeout(timer);
  }, []);
  if (!pieces.length) return null;
  // Over the whole window, whatever moves around in the page.
  return createPortal(
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 overflow-hidden motion-reduce:hidden"
    >
      {pieces.map((piece, i) => (
        <svg
          aria-hidden="true"
          className="absolute -top-12 animate-rain"
          fill="none"
          height={piece.size}
          key={`${piece.left}-${i}`}
          stroke={piece.color}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={3}
          style={
            {
              left: `${piece.left}%`,
              animationDelay: `${piece.delay}s`,
              animationDuration: `${piece.time}s`,
              "--turn": `${piece.turn}deg`,
              "--drift": `${piece.drift}px`,
            } as React.CSSProperties
          }
          viewBox="0 0 24 24"
          width={piece.size}
        >
          <path d={piece.shape} />
        </svg>
      ))}
    </div>,
    document.body
  );
};
