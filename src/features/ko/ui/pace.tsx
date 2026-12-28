"use client";

import { useEffect, useState } from "react";
import { Button, Notice } from "@/components/ui";
import type { RoomView } from "@/features/rooms/protocol";
import type { Locale } from "@/i18n/config";
import { dictionaryOf } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import type { KoView } from "../protocol";
import { hostName, type ScreenProps, useMoves } from "./screen";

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

/** The last seconds count. */
const SOON = 10;

const Clock = ({ view }: { view: RoomView<KoView> }) => {
  const seconds = useSeconds(view);
  if (seconds === null) return null;
  return (
    <span
      className={cn(
        "scribble scribble-sm rounded-full px-3.5 py-1 font-black text-lg tabular-nums",
        seconds <= SOON ? "scribble-danger" : "scribble-thin"
      )}
      role="timer"
    >
      <span
        className={cn("inline-block", seconds <= SOON && "animate-boop")}
        key={seconds <= SOON ? seconds : "calm"}
      >
        {clock(seconds)}
      </span>
    </span>
  );
};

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

/**
 * On top of every phase of a running game: the round, the time left, and the
 * host's break. In the middle of a round, that one starts at its end.
 */
export const Pace = ({ locale, view, room }: ScreenProps) => {
  const t = dictionaryOf(locale).ko;
  const { state } = view;
  const { move, busy, notice } = useMoves(room, locale);
  const inRound = state.phase === "draw" || state.phase === "guess";
  const isHost = view.host === view.you;
  const breaking = state.paused && !inRound;
  // There, “next round” is what ends the break.
  const further = breaking && state.phase === "reveal";
  return (
    <div className="mb-6 flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <p className="font-bold text-muted text-sm">
          {t.round(state.round, state.rounds)}
          {inRound && state.difficulty === "hard" && ` · ${t.hardWords}`}
        </p>
        {state.phase === "reveal" &&
          state.round < state.rounds &&
          !state.paused && <p className="font-bold text-sm">{t.nextIn}</p>}
        <Clock view={view} />
        {state.paused && (
          <p aria-live="polite" className="font-black text-lg">
            {inRound ? t.pauseSoon : t.paused}
          </p>
        )}
        {breaking && !isHost && (
          <p className="text-muted">{t.waitNext(hostName(view))}</p>
        )}
        {isHost && !further && (
          <Button
            disabled={busy}
            onClick={() => move({ type: "pause", on: !state.paused })}
            size="sm"
            variant="plain"
          >
            {!state.paused
              ? inRound
                ? t.pauseAfter
                : t.pause
              : inRound
                ? t.pauseNot
                : t.resume}
          </Button>
        )}
      </div>
      <News locale={locale} state={state} />
      {notice}
    </div>
  );
};
