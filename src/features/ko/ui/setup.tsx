"use client";

import type { CSSProperties } from "react";
import { Button } from "@/components/ui";
import { markerOf } from "@/features/rooms/colors";
import { LooksPicker } from "@/features/rooms/ui/looks";
import { dictionaryOf } from "@/i18n/dictionaries";
import { DealtCard } from "./dealt-card";
import { LevelSlider } from "./level-slider";
import { type ScreenProps, useMoves } from "./screen";

/**
 * What one picks for oneself, all in one's own color: name, face and color
 * before the game, the card and how many lines it has also between rounds.
 */
export const Setup = ({ locale, view, room }: ScreenProps) => {
  const t = dictionaryOf(locale).ko;
  const { move, busy, notice } = useMoves(room, locale);
  const { card } = view.state;
  const me = view.members.find((member) => member.id === view.you);

  const controls = (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <LevelSlider
        level={card.level}
        locale={locale}
        onLevel={(level) => move({ type: "level", level })}
      />
      <Button
        disabled={busy}
        onClick={() => move({ type: "swap" })}
        size="sm"
        variant="plain"
      >
        {t.swap}
      </Button>
    </div>
  );
  const heading = (
    <div>
      <h2 className="text-2xl">{t.yourCard}</h2>
      <p className="text-pretty text-muted">{t.cardHint}</p>
    </div>
  );

  return (
    <section
      className="scribble scribble-tone rounded-[28px] p-5 transition-colors sm:p-7"
      style={{ "--tone": markerOf(me?.color ?? 0) } as CSSProperties}
    >
      <div className="grid gap-x-12 gap-y-9 lg:grid-cols-2">
        {view.loose ? (
          <LooksPicker locale={locale} room={room} view={view} />
        ) : (
          <div className="flex flex-col gap-6">
            {heading}
            {controls}
            {notice}
          </div>
        )}
        <div className="flex flex-col gap-4">
          {view.loose && heading}
          <DealtCard label={t.yourCard} level={card.level} seed={card.seed} />
          {view.loose && controls}
          {view.loose && notice}
        </div>
      </div>
    </section>
  );
};
