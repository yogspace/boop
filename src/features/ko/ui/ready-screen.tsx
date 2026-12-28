"use client";

import { Button, Card } from "@/components/ui";
import { dictionaryOf } from "@/i18n/dictionaries";
import { News, useSeconds } from "./pace";
import { Playground } from "./playground";
import { type ScreenProps, useMoves } from "./screen";
import { Setup } from "./setup";
import { WordChoice } from "./word-choice";

/** Ten seconds to a round: the last chance to change one's things. */
export const ReadyScreen = (props: ScreenProps) => {
  const { locale, view, room } = props;
  const t = dictionaryOf(locale).ko;
  const { move, busy, notice } = useMoves(room, locale);
  const seconds = useSeconds(view) ?? 0;
  return (
    <div className="flex flex-col gap-8">
      <News locale={locale} state={view.state} />
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_1.3fr]">
        <div className="flex flex-col gap-8">
          <section className="flex flex-wrap items-center gap-x-8 gap-y-4">
            <span
              className="scribble scribble-bold scribble-sun flex h-28 w-28 items-center justify-center rounded-full font-black text-5xl tabular-nums"
              role="timer"
            >
              <span aria-hidden="true" className="animate-boop" key={seconds}>
                {seconds}
              </span>
              <span className="sr-only">{t.seconds(seconds)}</span>
            </span>
            <div className="flex flex-col items-start gap-3">
              <h2 className="text-3xl sm:text-4xl">{t.readyTitle}</h2>
              {view.host === view.you && (
                <Button
                  disabled={busy}
                  onClick={() => move({ type: "stop" })}
                  size="sm"
                  variant="plain"
                >
                  {t.stop}
                </Button>
              )}
            </div>
            {notice}
          </section>
          <Card className="scribble-sun p-5">
            <WordChoice {...props} />
          </Card>
        </div>
        <Playground {...props} />
      </div>
      <Setup {...props} />
    </div>
  );
};
