"use client";

import type { CSSProperties } from "react";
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
          <div>
            <h2 className="text-2xl">{t.yourCard}</h2>
            <p className="text-pretty text-muted">{t.cardHint}</p>
          </div>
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
 * Between two rounds only the card, small: a strip, or – beside the last
 * round's drawings – a narrow column.
 */
export const NextCard = ({
  className,
  ...props
}: ScreenProps & { className?: string }) => {
  const t = dictionaryOf(props.locale).ko;
  const { card, slider, swap, notice } = useCardMoves(props, "rounded-2xl");
  return (
    <section
      className={cn(
        "scribble scribble-tone flex shrink-0 flex-col gap-3 rounded-3xl p-4",
        className
      )}
      style={toneOf(props)}
    >
      <div className="grid grid-cols-[8rem_1fr] items-center gap-x-5 gap-y-2 [grid-template-areas:'card_title'_'card_slider'_'swap_slider'] lg:grid-cols-1 lg:gap-y-2.5 lg:[grid-template-areas:'title'_'card'_'slider'_'swap']">
        <h3 className="text-base tracking-normal [grid-area:title]">
          {t.nextCard}
        </h3>
        <div className="[grid-area:card] lg:mx-auto lg:w-44">{card}</div>
        <div className="[grid-area:slider]">{slider}</div>
        <div className="flex justify-center [grid-area:swap]">{swap}</div>
      </div>
      {notice}
    </section>
  );
};
