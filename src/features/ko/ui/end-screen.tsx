"use client";

import { type FormEvent, useState } from "react";
import { Confetti } from "@/components/confetti";
import { Star, Ticks } from "@/components/doodles";
import {
  Button,
  Card,
  FIELD_BOX,
  FIELD_INPUT,
  Notice,
  PILL,
} from "@/components/ui";
import { trackEvent } from "@/features/analytics/client";
import { LeaveButton } from "@/features/rooms/ui/leave";
import { WORD_LENGTH } from "@/features/words/word";
import { dictionaryOf } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { Gallery } from "./gallery";
import { hostName, type ScreenProps, useMoves } from "./screen";

/** After the last round: the result, new words, the vote. */
export const EndScreen = ({ locale, view, room }: ScreenProps) => {
  const t = dictionaryOf(locale).ko;
  const { state } = view;
  const { move, busy, notice } = useMoves(room, locale);
  const [word, setWord] = useState("");
  const isHost = view.host === view.you;
  const mistakes = state.mistakes.reduce((sum, n) => sum + n, 0);
  const won = mistakes < state.limit;
  const settled = state.settled.includes(view.you);
  const there = view.members.filter((member) => member.online).length;

  const suggest = async (event: FormEvent) => {
    event.preventDefault();
    if (!(await move({ type: "suggest", word }))) trackEvent("word-suggested");
  };

  const waiting = (
    <div className="mt-6 flex flex-wrap items-center gap-4 text-muted text-sm">
      {t.count(state.settled.length, there)}
      {isHost && (
        <Button
          disabled={busy}
          onClick={() => move({ type: "go" })}
          size="sm"
          variant="ghost"
        >
          {t.skip}
        </Button>
      )}
    </div>
  );

  return (
    <div className="flex flex-col gap-12">
      {won && <Confetti />}
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-8">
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
            {t.result(
              won,
              mistakes,
              state.rounds,
              Math.max(0, state.limit - 1)
            )}
          </p>
        </header>

        {state.phase === "suggest" && (
          <Card>
            <h3 className="text-2xl">{t.suggestTitle}</h3>
            <p className="mt-1 mb-5 text-muted">{t.suggestText}</p>
            {settled ? (
              <Notice tone="success">{t.suggested}</Notice>
            ) : (
              <form className="flex flex-wrap gap-3" onSubmit={suggest}>
                <span className={cn(FIELD_BOX, "min-w-48 flex-1")}>
                  <input
                    aria-label={t.suggestTitle}
                    autoComplete="off"
                    className={FIELD_INPUT}
                    maxLength={WORD_LENGTH.max}
                    onChange={(event) => setWord(event.target.value)}
                    placeholder={t.suggestPlaceholder}
                    value={word}
                  />
                </span>
                <Button disabled={busy || !word.trim()} type="submit">
                  {t.suggest}
                </Button>
                <Button
                  disabled={busy}
                  onClick={() => move({ type: "suggest", word: null })}
                  variant="ghost"
                >
                  {t.pass}
                </Button>
              </form>
            )}
            {waiting}
          </Card>
        )}

        {state.phase === "vote" && (
          <Card>
            <h3 className="text-2xl">{t.voteTitle}</h3>
            <p className="mt-1 mb-5 text-muted">{t.voteText}</p>
            <ul className="flex flex-wrap gap-3">
              {state.suggestions.map((suggestion) => (
                <li className="animate-pop-in" key={suggestion.id}>
                  <button
                    aria-pressed={state.vote === suggestion.id}
                    className={cn(PILL, "px-5 py-2.5 text-lg")}
                    disabled={busy}
                    onClick={() => move({ type: "vote", id: suggestion.id })}
                    type="button"
                  >
                    {suggestion.word}
                  </button>
                </li>
              ))}
            </ul>
            {waiting}
          </Card>
        )}

        {state.phase === "end" && (
          <>
            <Card className="scribble-sun text-center">
              {state.winner ? (
                <>
                  <h3 className="text-muted text-sm tracking-normal">
                    {t.winner}
                  </h3>
                  <p className="mt-2 flex items-center justify-center gap-3 font-black text-4xl tracking-tight">
                    <Star className="boil h-8 w-8 shrink-0" />
                    {state.winner.word}
                  </p>
                  <p className="mt-1 font-bold">
                    {t.votes(state.winner.votes)}
                  </p>
                  <p className="mt-3 text-muted">
                    {t.outcome[state.winner.outcome]}
                  </p>
                </>
              ) : (
                <p className="text-lg">{t.noWinner}</p>
              )}
            </Card>
            <div className="flex flex-col items-center gap-3 text-center">
              {isHost ? (
                <>
                  <Button
                    disabled={busy}
                    onClick={() => move({ type: "again" })}
                    size="lg"
                    variant="go"
                  >
                    {t.again}
                  </Button>
                  <p className="text-muted text-sm">{t.againHint}</p>
                </>
              ) : (
                <>
                  <p className="max-w-sm text-balance text-muted">
                    {t.waitAgain(hostName(view))}
                  </p>
                  <LeaveButton locale={locale} room={room} />
                </>
              )}
            </div>
          </>
        )}
        {notice}
      </div>
      <Gallery locale={locale} pieces={state.gallery} />
    </div>
  );
};
