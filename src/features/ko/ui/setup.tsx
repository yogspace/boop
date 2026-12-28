"use client";

import { AnimatePresence, m } from "motion/react";
import { type CSSProperties, useId, useState } from "react";
import { Gear } from "@/components/doodles";
import { SPRING } from "@/components/motion";
import { Button } from "@/components/ui";
import { markerOf } from "@/features/rooms/colors";
import { LooksPicker } from "@/features/rooms/ui/looks";
import { dictionaryOf } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { DealtCard } from "./dealt-card";
import { LevelSlider } from "./level-slider";
import { type ScreenProps, useMoves } from "./screen";

/** A box in one's own color. */
const toneOf = ({ view }: ScreenProps) => {
  const me = view.members.find((member) => member.id === view.you);
  return { "--tone": markerOf(me?.color ?? 0) } as CSSProperties;
};

/** One's card and what can be done with it: fewer lines, another one. */
const useCardMoves = ({ locale, view, room }: ScreenProps, paper?: string) => {
  const t = dictionaryOf(locale).ko;
  const { move, busy, notice } = useMoves(room, locale);
  const { level, seed } = view.state.card;
  return {
    notice,
    card: (
      <DealtCard
        className={paper}
        label={t.yourCard}
        level={level}
        seed={seed}
      />
    ),
    slider: (
      <LevelSlider
        level={level}
        locale={locale}
        onLevel={(next) => move({ type: "level", level: next })}
      />
    ),
    swap: (
      <Button
        disabled={busy}
        onClick={() => move({ type: "swap" })}
        size="sm"
        variant="plain"
      >
        {t.swap}
      </Button>
    ),
  };
};

/** Before the game: name, face and color, and one's card. */
export const Setup = (props: ScreenProps) => {
  const { locale, room, view } = props;
  const t = dictionaryOf(locale).ko;
  const { card, slider, swap, notice } = useCardMoves(props);
  return (
    <section
      className="scribble scribble-tone rounded-[28px] p-5 transition-colors sm:p-7"
      style={toneOf(props)}
    >
      <div className="grid gap-x-12 gap-y-9 lg:grid-cols-2">
        <LooksPicker locale={locale} room={room} view={view} />
        <div className="flex flex-col gap-4">
          <h2 className="text-2xl">{t.yourCard}</h2>
          {card}
          <div className="flex flex-wrap items-end justify-between gap-4">
            {slider}
            {swap}
          </div>
          {notice}
        </div>
      </div>
    </section>
  );
};

/**
 * Between two rounds only the card: beside the last round's drawings, on a
 * phone above them. What can be done with it comes out from behind a button.
 */
export const NextCard = ({
  className,
  ...props
}: ScreenProps & { className?: string }) => {
  const t = dictionaryOf(props.locale).ko;
  const { card, slider, swap, notice } = useCardMoves(props, "rounded-2xl");
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <section
      className={cn(
        "scribble scribble-tone flex flex-col rounded-3xl p-4",
        className
      )}
      style={toneOf(props)}
    >
      <div className="grid grid-cols-[3fr_2fr] items-center gap-x-4 gap-y-3 max-md:[grid-template-areas:'card_title'_'card_adjust'] md:grid-cols-1">
        <h3 className="text-base tracking-normal max-md:self-end max-md:[grid-area:title]">
          {t.nextCard}
        </h3>
        <div className="max-md:[grid-area:card]">{card}</div>
        <div className="flex max-md:self-start max-md:[grid-area:adjust] md:justify-center">
          <Button
            aria-controls={id}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            size="sm"
            variant="plain"
          >
            <Gear
              className={cn(
                "h-4.5 w-4.5 transition-transform duration-300",
                open && "rotate-90"
              )}
            />
            {t.adjust}
          </Button>
        </div>
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <m.div
            animate={{ height: "auto", opacity: 1 }}
            // Its own padding, for no border to be cut off while it unfolds.
            className="-mx-2 -mb-2 overflow-hidden px-2"
            exit={{ height: 0, opacity: 0 }}
            id={id}
            initial={{ height: 0, opacity: 0 }}
            transition={SPRING.soft}
          >
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 pt-4 pb-2 md:flex-col md:items-center">
              {slider}
              {swap}
            </div>
          </m.div>
        )}
      </AnimatePresence>
      {notice}
    </section>
  );
};
