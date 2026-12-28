"use client";

import { Button, ROUND_BUTTON } from "@/components/ui";
import { trackEvent } from "@/features/analytics/client";
import { isIn } from "@/features/rooms/protocol";
import { dictionaryOf } from "@/i18n/dictionaries";
import { PLAYERS, ROUNDS } from "../protocol";
import { DrawTime } from "./draw-time";
import { clock } from "./pace";
import { hostName, type ScreenProps, useMoves, useOwn } from "./screen";
import { WordChoice } from "./word-choice";

const enough = ({ view }: ScreenProps) =>
  view.members.filter((member) => member.online && isIn(member)).length >=
  PLAYERS.min;

/** What the host sets before the game, and the start of it. */
const Settings = (props: ScreenProps) => {
  const { locale, view, room } = props;
  const t = dictionaryOf(locale).ko;
  const { move, busy, notice } = useMoves(room, locale);
  const [rounds, setRounds] = useOwn(view.state.rounds);

  const step = (by: 1 | -1) => (
    <button
      aria-label={by > 0 ? t.more : t.fewer}
      className={ROUND_BUTTON}
      disabled={rounds === (by > 0 ? ROUNDS.max : ROUNDS.min)}
      onClick={() => {
        setRounds(rounds + by);
        move({ type: "rounds", rounds: rounds + by });
      }}
      type="button"
    >
      {by > 0 ? "+" : "–"}
    </button>
  );

  return (
    <>
      <div className="flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-2 sm:gap-x-8 lg:w-auto">
        <div className="flex items-center gap-2">
          {step(-1)}
          <span
            aria-live="polite"
            className="flex min-w-12 flex-col items-center leading-none"
          >
            <span className="animate-boop font-black text-2xl" key={rounds}>
              {rounds}
            </span>
            <span className="font-bold text-xs">{t.rounds}</span>
          </span>
          {step(1)}
        </div>
        <WordChoice {...props} />
        <div className="min-w-40 flex-1 lg:w-52 lg:flex-none">
          <DrawTime {...props} />
        </div>
        <Button
          disabled={busy || !enough(props)}
          onClick={async () => {
            if (!(await move({ type: "start" }))) trackEvent("game-started");
          }}
          variant="go"
        >
          {t.start}
        </Button>
      </div>
      {!enough(props) && <p className="text-muted text-sm">{t.needTwo}</p>}
      {notice}
    </>
  );
};

/** The same for the others: only the values, as they change. */
const Facts = (props: ScreenProps) => {
  const { locale, view } = props;
  const t = dictionaryOf(locale).ko;
  const { rounds, drawTime, difficulty } = view.state;
  const facts = [
    [t.rounds, String(rounds)],
    [t.drawTime, t.minutes(clock(drawTime))],
    [t.words, t.difficulties[difficulty]],
  ];
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-1.5">
      <dl aria-live="polite" className="flex gap-x-6 sm:gap-x-10">
        {facts.map(([name, value]) => (
          <div className="flex flex-col-reverse items-center" key={name}>
            <dt className="text-xs sm:text-sm">{name}</dt>
            <dd className="font-black text-lg tabular-nums leading-tight">
              <span className="inline-block animate-boop" key={value}>
                {value}
              </span>
            </dd>
          </div>
        ))}
      </dl>
      <p className="text-muted text-sm">
        {enough(props) ? t.waitHost(hostName(view)) : t.needTwo}
      </p>
    </div>
  );
};

/** In the bar at the bottom of the lobby (Docked). */
export const GameSetup = (props: ScreenProps) =>
  props.view.host === props.view.you ? (
    <Settings {...props} />
  ) : (
    <Facts {...props} />
  );
