"use client";

import { m } from "motion/react";
import { useMemo } from "react";
import { SPRING } from "@/components/motion";
import { markerOf } from "@/features/rooms/colors";
import { Avatar } from "@/features/rooms/ui/avatar";
import type { Locale } from "@/i18n/config";
import { dictionaryOf } from "@/i18n/dictionaries";
import { inkBox, inkPath, unpackInk } from "../ink";
import type { KoView } from "../protocol";
import { useCard } from "./sheet";

type Piece = KoView["gallery"][number];

/** Only what was drawn, as big as it fits, without the card's dots. */
const Drawn = ({ piece, tilt }: { piece: Piece; tilt: number }) => {
  const card = useCard(piece.seed);
  const ink = useMemo(() => unpackInk(piece.ink), [piece.ink]);
  const box = card && inkBox(card, piece.level, ink);
  return (
    <m.figure
      animate={{ opacity: 1, scale: 1, rotate: tilt }}
      className="flex w-36 flex-col items-center gap-1.5 sm:w-48"
      data-point={`gallery-${piece.round}-${piece.id}`}
      initial={{ opacity: 0, scale: 0.5, rotate: tilt * 6 }}
      transition={SPRING.bouncy}
      whileHover={{ scale: 1.08, rotate: 0 }}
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
            strokeWidth={5}
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>
      <figcaption className="text-center">
        <span className="block font-black text-lg leading-tight">
          {piece.word}
        </span>
        <span className="flex items-center justify-center gap-1.5 font-medium text-muted text-sm">
          <Avatar
            avatar={piece.avatar}
            className="h-5 w-5"
            color={piece.color}
          />
          {piece.name}
        </span>
      </figcaption>
    </m.figure>
  );
};

/** All drawings of the game, once more, at its end. */
export const Gallery = ({
  locale,
  pieces,
}: {
  locale: Locale;
  pieces: Piece[];
}) => {
  const t = dictionaryOf(locale).ko;
  if (!pieces.length) return null;
  return (
    <section>
      <h3 className="mb-6 text-center text-3xl">{t.gallery}</h3>
      <div className="flex flex-wrap justify-center gap-x-8 gap-y-10">
        {pieces.map((piece, i) => (
          <Drawn
            key={`${piece.round}-${piece.id}`}
            piece={piece}
            // Pinned up by hand, each a little askew – always the same way.
            tilt={((i * 37) % 9) - 4}
          />
        ))}
      </div>
    </section>
  );
};
