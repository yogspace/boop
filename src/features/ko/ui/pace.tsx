"use client";

import { useEffect, useState } from "react";
import { Notice } from "@/components/ui";
import type { RoomView } from "@/features/rooms/protocol";
import type { Locale } from "@/i18n/config";
import { dictionaryOf } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import type { KoView } from "../protocol";
import type { ScreenProps } from "./screen";

/**
 * Seconds until the game goes on by itself, or null while no clock runs. The
 * server counts, too – and is the one that goes on.
 */
export const useSeconds = (view: RoomView<KoView>) => {
  const { timeLeft } = view.state;
  const [left, setLeft] = useState(timeLeft);
  // With every news from the server – `view` is new then – set right again.
  useEffect(() => {
    const { timeLeft: now } = view.state;
    setLeft(now);
    if (now === null) return;
    const end = Date.now() + now;
    const timer = setInterval(
      () => setLeft(Math.max(0, end - Date.now())),
      200
    );
    return () => clearInterval(timer);
  }, [view]);
  return left === null ? null : Math.ceil(left / 1000);
};

/** As on a clock, 1:05. */
export const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/** Who slept through a round, and why the game is back in the lobby. */
export const News = ({ locale, state }: { locale: Locale; state: KoView }) => {
  const t = dictionaryOf(locale).ko;
  const { asleep, note } = state;
  if (!(asleep.length || note)) return null;
  return (
    <div className="flex flex-col items-start gap-3">
      {asleep.length > 0 && (
        <Notice>
          {t.asleep(new Intl.ListFormat(locale).format(asleep), asleep.length)}
        </Notice>
      )}
      {note && <Notice>{t.notes[note]}</Notice>}
    </div>
  );
};

/** On top of a running game: which round it is, and what is new. */
export const Pace = ({ locale, view }: ScreenProps) => {
  const t = dictionaryOf(locale).ko;
  const { phase, round, rounds, difficulty, paused } = view.state;
  const inRound = phase === "draw" || phase === "guess";
  return (
    <div
      className={cn(
        "flex flex-col gap-4",
        // Between two rounds everything is to fit in the window.
        phase === "reveal" || phase === "ready" ? "mb-2" : "mb-2 sm:mb-6"
      )}
    >
      <p aria-live="polite" className="font-bold text-muted text-sm">
        {t.round(round, rounds)}
        {difficulty === "hard" && ` · ${t.hardWords}`}
        {inRound && paused && ` · ${t.pauseSoon}`}
      </p>
      <News locale={locale} state={view.state} />
    </div>
  );
};
