"use client";

import { Button } from "@/components/ui";
import { LooksPicker } from "@/features/rooms/ui/looks";
import { dictionaryOf } from "@/i18n/dictionaries";
import { LevelSlider } from "./level-slider";
import { type ScreenProps, useMoves } from "./screen";
import { Sheet } from "./sheet";

/**
 * What one picks for oneself: name, face and color before the game, the card
 * and how many lines it has also between rounds.
 */
export const Setup = ({ locale, view, room }: ScreenProps) => {
  const t = dictionaryOf(locale).ko;
  const { move, busy, notice } = useMoves(room, locale);
  const { card } = view.state;
  return (
    <div className="grid gap-x-12 gap-y-10 lg:grid-cols-[1fr_1.15fr]">
      {view.loose && <LooksPicker locale={locale} room={room} view={view} />}
      <section data-point="card">
        <h2 className="text-2xl">{t.yourCard}</h2>
        <p className="mb-4 text-pretty text-muted">{t.cardHint}</p>
        <Sheet label={t.yourCard} level={card.level} seed={card.seed} />
        <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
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
        {notice && <div className="mt-4">{notice}</div>}
      </section>
    </div>
  );
};
