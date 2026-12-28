"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { dictionaryOf } from "@/i18n/dictionaries";
import { type ScreenProps, useMoves } from "./screen";
import { Setup } from "./setup";

/** Seconds to go. The server counts, too – and is the one that starts. */
const useSeconds = (view: ScreenProps["view"]) => {
  const { startsIn } = view.state;
  const [left, setLeft] = useState(startsIn ?? 0);
  // With every news from the server – `view` is new then – set right again.
  useEffect(() => {
    const end = Date.now() + (view.state.startsIn ?? 0);
    const tick = () => setLeft(Math.max(0, end - Date.now()));
    tick();
    const timer = setInterval(tick, 200);
    return () => clearInterval(timer);
  }, [view]);
  return Math.ceil(left / 1000);
};

/** Ten seconds to a round: the last chance to change one's things. */
export const ReadyScreen = (props: ScreenProps) => {
  const { locale, view, room } = props;
  const t = dictionaryOf(locale).ko;
  const { move, busy, notice } = useMoves(room, locale);
  const seconds = useSeconds(view);
  return (
    <div className="flex flex-col gap-12">
      <section className="flex flex-wrap items-center gap-x-8 gap-y-4">
        <span
          className="scribble scribble-bold flex h-24 w-24 items-center justify-center rounded-full font-black text-5xl tabular-nums"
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
      <Setup {...props} />
    </div>
  );
};
