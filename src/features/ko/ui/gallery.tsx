"use client";

import { m } from "motion/react";
import { useMemo } from "react";
import { SPRING } from "@/components/motion";
import { markerOf } from "@/features/rooms/colors";
import { Avatar } from "@/features/rooms/ui/avatar";
import { LiveField } from "@/features/rooms/ui/pointers";
import type { Locale } from "@/i18n/config";
import { dictionaryOf } from "@/i18n/dictionaries";
import { inkBox, inkPath, unpackInk } from "../ink";
import type { KoView } from "../protocol";
import { drawing, turnBy, useCard } from "./sheet";

type Piece = KoView["gallery"][number];

/** Only what was drawn, as big as it fits, without the card's dots. */
const Drawn = ({ piece, at }: { piece: Piece; at: number }) => {
  const card = useCard(piece.seed);
  const ink = useMemo(() => unpackInk(piece.ink), [piece.ink]);
  const box = card && inkBox(card, piece.level, piece.angle, ink);
  // Pinned up by hand, each a little askew, always the same way.
  const tilt = ((at * 37) % 9) - 4;
  return (
    <m.figure
      animate={{ opacity: 1, scale: 1, rotate: tilt }}
      initial={{ opacity: 0, scale: 0.4, rotate: tilt * 8 }}
      transition={{ ...SPRING.bouncy, delay: 0.1 + Math.min(at, 20) * 0.07 }}
    >
      <svg
        aria-label={`${piece.name}: ${piece.word}`}
        className="aspect-square w-full overflow-visible"
        fill="none"
        role="img"
        viewBox={box ?? "0 0 1 1"}
      >
        {card && box && (
          <path
            d={inkPath(card, piece.level, ink)}
            stroke={markerOf(piece.color)}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={11}
            transform={turnBy(piece.angle)}
            {...drawing(400 + Math.min(at, 20) * 140)}
          />
        )}
      </svg>
      <figcaption className="mt-[0.4em] h-[3.4em] text-center leading-tight">
        <span className="block truncate font-black">{piece.word}</span>
        <span className="flex items-center justify-center gap-[0.3em] font-medium text-[0.8em] text-muted">
          <Avatar
            avatar={piece.avatar}
            className="h-[1.6em] w-[1.6em]"
            color={piece.color}
          />
          <span className="truncate">{piece.name}</span>
        </span>
      </figcaption>
    </m.figure>
  );
};

/**
 * All drawings of the game, once more, at its end. Everything in it is
 * measured by its width (cqw), so it is the same picture on every screen and
 * the others' pointers are where they belong.
 */
export const Gallery = ({
  locale,
  pieces,
}: {
  locale: Locale;
  pieces: Piece[];
}) => {
  const t = dictionaryOf(locale).ko;
  if (!pieces.length) return null;
  const columns = pieces.length <= 4 ? 2 : pieces.length <= 24 ? 3 : 4;
  return (
    <section className="w-full">
      <h3 className="mb-4 text-center text-3xl">{t.gallery}</h3>
      <LiveField
        at="gallery"
        className="scribble w-full rounded-3xl"
        style={{ containerType: "inline-size" }}
        trails
      >
        <div
          className="grid p-[5cqw]"
          style={{
            gap: "4cqw 6cqw",
            gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
            fontSize: `${11 / columns}cqw`,
          }}
        >
          {pieces.map((piece, at) => (
            <Drawn at={at} key={`${piece.round}-${piece.id}`} piece={piece} />
          ))}
        </div>
      </LiveField>
    </section>
  );
};
