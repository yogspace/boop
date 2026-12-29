"use client";

import { Confetti } from "@/components/confetti";
import { Ticks } from "@/components/doodles";
import { Button } from "@/components/ui";
import { LeaveButton } from "@/features/rooms/ui/leave";
import { dictionaryOf } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { DockAction } from "./dock";
import { Gallery } from "./gallery";
import { NewWord } from "./new-word";
import { type ScreenProps, useMoves } from "./screen";
import { Trophies } from "./trophies";

/**
 * After the last round: the result, who was best at what, all drawings, and
 * new words beside.
 */
export const EndScreen = (props: ScreenProps) => {
  const { locale, view, room } = props;
  const t = dictionaryOf(locale).ko;
  const { state } = view;
  const { move, busy, notice } = useMoves(room, locale);
  const mistakes = state.mistakes.reduce((sum, n) => sum + n, 0);
  const won = mistakes < state.limit;

  return (
    <div className="flex flex-col gap-10">
      {won && <Confetti />}
      <header className="flex flex-col items-center text-center">
        {won && <Ticks className="boil h-9 w-16" />}
        <h2
          className={cn(
            "text-5xl sm:text-6xl",
            won ? "text-go" : "text-danger"
          )}
        >
          {won ? t.won : t.lost}
        </h2>
        <p className="mt-3 text-balance text-lg">
          {t.result(won, mistakes, state.rounds, Math.max(0, state.limit - 1))}
        </p>
      </header>
      <Trophies locale={locale} trophies={state.trophies} />
      <div className="grid items-start gap-x-8 gap-y-10 lg:grid-cols-[1.35fr_1fr]">
        <Gallery locale={locale} pieces={state.gallery} />
        <div className="max-lg:order-first lg:sticky lg:top-6">
          <NewWord {...props} />
        </div>
      </div>
      <DockAction notice={notice}>
        {view.host === view.you ? (
          <Button
            disabled={busy}
            onClick={() => move({ type: "again" })}
            variant="go"
          >
            {t.again}
          </Button>
        ) : (
          <LeaveButton locale={locale} room={room} />
        )}
      </DockAction>
    </div>
  );
};
