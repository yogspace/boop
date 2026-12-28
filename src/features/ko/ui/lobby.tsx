"use client";

import { Button, Card, ROUND_BUTTON } from "@/components/ui";
import { trackEvent } from "@/features/analytics/client";
import { MARKERS } from "@/features/rooms/colors";
import { dictionaryOf } from "@/i18n/dictionaries";
import { PLAYERS, ROUNDS } from "../protocol";
import { DrawTime } from "./draw-time";
import { News } from "./pace";
import { Playground } from "./playground";
import { hostName, type ScreenProps, useMoves } from "./screen";
import { Setup } from "./setup";
import { WordChoice } from "./word-choice";

/**
 * Before the game, in three parts, each in its color: what the host sets
 * (yellow) beside the field to meet in, and what one picks for oneself (in
 * one's own).
 */
export const Lobby = (props: ScreenProps) => {
  const { locale, view, room } = props;
  const t = dictionaryOf(locale).ko;
  const { move, busy, notice } = useMoves(room, locale);
  const { state } = view;
  const isHost = view.host === view.you;
  const open = state.phase === "lobby";
  const enough =
    view.members.filter((member) => member.online).length >= PLAYERS.min;

  const step = (by: 1 | -1) => (
    <button
      aria-label={by > 0 ? t.more : t.fewer}
      className={ROUND_BUTTON}
      disabled={
        busy || !open || state.rounds === (by > 0 ? ROUNDS.max : ROUNDS.min)
      }
      onClick={() => move({ type: "rounds", rounds: state.rounds + by })}
      type="button"
    >
      {by > 0 ? "+" : "–"}
    </button>
  );

  return (
    <div className="flex flex-col gap-8">
      <News locale={locale} state={state} />
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_1.3fr]">
        <Card className="scribble-sun flex flex-col gap-5">
          <div className="flex min-h-10 items-center justify-between gap-4">
            <h2 className="font-bold text-base tracking-normal">{t.rounds}</h2>
            <div className="flex items-center gap-2">
              {isHost && step(-1)}
              <span
                aria-live="polite"
                className="min-w-9 text-center font-black text-3xl"
              >
                <span className="inline-block animate-boop" key={state.rounds}>
                  {state.rounds}
                </span>
              </span>
              {isHost && step(1)}
            </div>
          </div>
          <DrawTime {...props} />
          <WordChoice {...props} />
          {isHost ? (
            <Button
              className="mt-1 w-full"
              disabled={busy || !enough || !open}
              onClick={async () => {
                if (!(await move({ type: "start" }))) {
                  trackEvent("game-started");
                }
              }}
              size="lg"
              variant="go"
            >
              {t.start}
            </Button>
          ) : (
            enough && <p className="text-muted">{t.waitHost(hostName(view))}</p>
          )}
          {!enough && <p className="text-muted">{t.needTwo}</p>}
          {notice}
        </Card>
        <Playground {...props} />
      </div>

      <Setup {...props} />

      <section className="mt-4">
        <h2 className="mb-5 text-2xl">{t.howTitle}</h2>
        <ol className="grid gap-x-10 gap-y-5 md:grid-cols-3">
          {t.how.map((text, i) => (
            <li className="flex gap-3" key={text}>
              <span
                className="font-black text-4xl leading-8"
                style={{ color: MARKERS[i] }}
              >
                {i + 1}
              </span>
              <span className="text-pretty">{text}</span>
            </li>
          ))}
        </ol>
        <p className="mt-6 max-w-2xl text-pretty text-muted text-sm">
          {t.clockHint}
        </p>
      </section>
    </div>
  );
};
