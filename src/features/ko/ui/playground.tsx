"use client";

import { LiveField } from "@/features/rooms/ui/pointers";
import { cn } from "@/lib/cn";
import { CARD } from "../card";
import type { ScreenProps } from "./screen";
import { CardArt, CUT, useCard } from "./sheet";

/** Half as high as wide, on every screen: a strip out of a card. */
const STRIP = {
  height: CARD.width / 2,
  top: (CARD.height - CARD.width / 2) / 2,
};

/** The team's own card, the same for everyone in it. */
const seedOf = (code: string) =>
  [...code].reduce((sum, letter) => sum * 31 + letter.charCodeAt(0), 7) %
  100_000;

/** While waiting for the game: a field where everyone sees everyone move. */
export const Playground = ({ view }: Pick<ScreenProps, "view">) => {
  const card = useCard(seedOf(view.code));
  return (
    <LiveField
      at="playground"
      className="scribble aspect-[2/1] w-full touch-none rounded-3xl"
      trails
    >
      <svg
        aria-hidden="true"
        className={cn("h-full w-full opacity-60", CUT)}
        viewBox={`0 ${STRIP.top} ${CARD.width} ${STRIP.height}`}
      >
        {card && <CardArt card={card} level={3} />}
      </svg>
    </LiveField>
  );
};
