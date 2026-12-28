"use client";

import { Button, ROUND_BUTTON } from "@/components/ui";
import { trackEvent } from "@/features/analytics/client";
import { dictionaryOf } from "@/i18n/dictionaries";
import { PLAYERS, ROUNDS } from "../protocol";
import { DrawTime } from "./draw-time";
import { News } from "./pace";
import { hostName, type ScreenProps, useMoves } from "./screen";
import { Setup } from "./setup";

/** Before the game: starting it, one's own things, the rules. */
export const Lobby = (props: ScreenProps) => {
  const { locale, view, room } = props;
  const t = dictionaryOf(locale).ko;
  const { move, busy, notice } = useMoves(room, locale);
  const { state } = view;
  const isHost = view.host === view.you;
  const enough =
    view.members.filter((member) => member.online).length >= PLAYERS.min;

  return (
    <div className="flex flex-col gap-12">
      <News locale={locale} state={state} />
      <section className="flex flex-wrap items-center gap-x-10 gap-y-5">
        <div className="flex items-center gap-3">
          <h2 className="mr-1 text-2xl">{t.rounds}</h2>
          {isHost && (
            <button
              aria-label={t.fewer}
              className={ROUND_BUTTON}
              disabled={busy || state.rounds <= ROUNDS.min}
              onClick={() => move({ type: "rounds", rounds: state.rounds - 1 })}
              type="button"
            >
              –
            </button>
          )}
          <span
            aria-live="polite"
            className="min-w-8 text-center font-black text-3xl"
          >
            {state.rounds}
          </span>
          {isHost && (
            <button
              aria-label={t.more}
              className={ROUND_BUTTON}
              disabled={busy || state.rounds >= ROUNDS.max}
              onClick={() => move({ type: "rounds", rounds: state.rounds + 1 })}
              type="button"
            >
              +
            </button>
          )}
        </div>
        <DrawTime {...props} />
        {isHost && (
          <Button
            disabled={busy || !enough}
            onClick={async () => {
              if (!(await move({ type: "start" }))) trackEvent("game-started");
            }}
            size="lg"
          >
            {t.start}
          </Button>
        )}
        {enough ? (
          !isHost && <p className="text-muted">{t.waitHost(hostName(view))}</p>
        ) : (
          <p className="text-muted">{t.needTwo}</p>
        )}
        {notice}
      </section>

      <Setup {...props} />

      <section>
        <h2 className="mb-5 text-2xl">{t.howTitle}</h2>
        <ol className="grid gap-x-10 gap-y-5 md:grid-cols-3">
          {t.how.map((step, i) => (
            <li className="flex gap-3" key={step}>
              <span className="font-black text-3xl leading-7">{i + 1}</span>
              <span className="text-pretty">{step}</span>
            </li>
          ))}
        </ol>
        <p className="mt-6 max-w-2xl text-pretty text-muted">{t.clockHint}</p>
      </section>
    </div>
  );
};
