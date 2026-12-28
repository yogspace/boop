"use client";

import { AnimatePresence, m } from "motion/react";
import { type CSSProperties, type FormEvent, useState } from "react";
import { Star, Ticks } from "@/components/doodles";
import { SPRING } from "@/components/motion";
import { Button, FIELD_BOX, FIELD_INPUT } from "@/components/ui";
import { trackEvent } from "@/features/analytics/client";
import { markerOf } from "@/features/rooms/colors";
import { Avatar } from "@/features/rooms/ui/avatar";
import { Lookers, usePointed } from "@/features/rooms/ui/pointers";
import { WORD_LENGTH } from "@/features/words/word";
import { dictionaryOf } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { IDEAS, type Suggestion } from "../protocol";
import { Clock } from "./dock";
import { type ScreenProps, useMoves } from "./screen";

/** So big that the longest part of a word fits into the ball (rem). */
const sizeIn = (word: string) => {
  const longest = Math.max(...word.split(/[\s-]/).map((part) => part.length));
  return Math.min(1.75, 15 / longest);
};

/** A crystal ball. It shows the word that leads, or only dotted lines. */
const Ball = ({ best, won }: { best?: Suggestion; won: boolean }) => (
  <div className="relative w-56">
    {won && (
      <Ticks className="boil -top-7 -translate-x-1/2 absolute left-1/2 h-8 w-14 animate-boop" />
    )}
    <m.div
      // Shakes for every new word: no two shakes are the same numbers, or
      // the second one wouldn't happen.
      animate={{
        rotate: best ? [0, -7 - best.id / 50, 5, -3, won ? 0.01 : 0] : 0,
      }}
      initial={false}
      transition={{ duration: 0.6 }}
    >
      <svg
        aria-hidden="true"
        className="h-auto w-full overflow-visible"
        fill="none"
        stroke="var(--color-ink)"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={4.5}
        viewBox="0 0 200 190"
      >
        <path
          d="M60 146C56.4 157 50.6 166 44.5 177.5C81 185.6 119 185.8 156 177C150.4 166 143.8 157 140.4 145.6"
          fill="var(--color-card)"
        />
        <path d="M52.4 163.6C84 170.6 116.5 170.8 148 163" />
        <path
          className="transition-[fill] duration-500"
          d="M100.6 8.4C141.5 7.6 174.6 40.6 174.3 82.4C174 123.6 141.2 156.2 99.4 156C58.8 155.8 25.6 122.9 25.8 81.6C26 41.2 59.4 9.2 100.6 8.4Z"
          style={{
            fill: won
              ? "var(--color-sun)"
              : best
                ? `color-mix(in srgb, ${markerOf(best.by.color)} 14%, white)`
                : "var(--color-card)",
          }}
        />
        <path d="M42.6 66C47 49.6 57.4 37 71.6 29.8" />
        {!best && (
          <path
            className="boil"
            d="M56 104C60 74 92 58 112 74C130 90 112 116 94 106C78 94 100 62 146 78M70 128C96 138 126 132 144 108"
            stroke="#a3a39e"
            strokeDasharray="0 9"
          />
        )}
        <path
          className="boil"
          d="M14 27V41M7 34H21M186 24V36M180 30H192M192 112V122M187 117H197"
          strokeWidth={3.5}
        />
      </svg>
    </m.div>
    <div className="absolute inset-x-[15%] top-[5%] flex h-[76%] items-center justify-center text-center">
      <AnimatePresence mode="popLayout">
        {best && (
          <m.p
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            className="font-black leading-tight tracking-tight"
            exit={{ opacity: 0, scale: 0.3 }}
            initial={{ opacity: 0, scale: 0.3, rotate: -14 }}
            key={best.id}
            style={{ fontSize: `${sizeIn(best.word)}rem` }}
            transition={SPRING.bouncy}
          >
            {best.word}
          </m.p>
        )}
      </AnimatePresence>
    </div>
  </div>
);

/** A word someone had the idea for, in their color, with who is for it. */
const Idea = ({
  idea,
  mine,
  won,
  over,
  locale,
  view,
  onVote,
}: Pick<ScreenProps, "locale" | "view"> & {
  idea: Suggestion;
  /** One's own vote is on it. */
  mine: boolean;
  won: boolean;
  over: boolean;
  onVote: () => void;
}) => {
  const t = dictionaryOf(locale).ko;
  const { id, word, by, voters } = idea;
  const at = `idea-${id}`;
  const who = usePointed(at);
  return (
    <m.li
      animate={{ opacity: 1, scale: 1, rotate: ((id * 5) % 7) - 3 }}
      className="relative"
      data-point={at}
      initial={{ opacity: 0, scale: 0.3, rotate: 20 }}
      layout
      transition={SPRING.bouncy}
    >
      <button
        aria-pressed={mine}
        className={cn(
          "scribble flex min-h-11 items-center gap-2 rounded-2xl px-4 py-1.5 font-black transition-[font-size]",
          won ? "scribble-sun" : "scribble-tone",
          (mine || won) && "scribble-bold",
          !over && "hover:scale-105 active:scale-95"
        )}
        disabled={over}
        onClick={onVote}
        style={
          {
            ...(!won && { "--tone": markerOf(by.color) }),
            // Grows with every vote.
            fontSize: `${1 + Math.min(voters.length, 5) * 0.1}rem`,
          } as CSSProperties
        }
        title={t.ideaBy(by.name)}
        type="button"
      >
        {won && <Star className="boil h-5 w-5 shrink-0" />}
        {word}
        {voters.length > 0 && (
          <span className="-mr-1.5 flex pl-1.5">
            <span className="sr-only">{t.votes(voters.length)}</span>
            {voters.map((voter) => {
              const member = view.members.find((one) => one.id === voter);
              return (
                member && (
                  <span
                    className="-ml-1.5 animate-boop rounded-full border-2 bg-card p-0.5"
                    key={voter}
                    style={{ borderColor: markerOf(member.color) }}
                    title={member.name}
                  >
                    <Avatar
                      avatar={member.avatar}
                      className="h-5 w-5"
                      color={member.color}
                    />
                  </span>
                )
              );
            })}
          </span>
        )}
      </button>
      <Lookers who={who} />
    </m.li>
  );
};

/**
 * Something to do while the drawings are looked at: new words for the game.
 * Whoever likes suggests some and votes for one; nobody waits for it.
 */
export const NewWord = ({ locale, view, room }: ScreenProps) => {
  const t = dictionaryOf(locale).ko;
  const { suggestions, winner, timeLeft } = view.state;
  const { move, busy, notice } = useMoves(room, locale);
  const [word, setWord] = useState("");
  const vote = suggestions.find(({ voters }) => voters.includes(view.you))?.id;
  const most = Math.max(0, ...suggestions.map(({ voters }) => voters.length));
  const best = winner
    ? suggestions[winner.id]
    : most
      ? suggestions.find(({ voters }) => voters.length === most)
      : undefined;
  const full =
    suggestions.filter(({ by }) => by.id === view.you).length >= IDEAS;

  const suggest = async (event: FormEvent) => {
    event.preventDefault();
    if (await move({ type: "suggest", word })) return;
    setWord("");
    trackEvent("word-suggested");
  };

  return (
    <section className="flex flex-col">
      <h3 className="mb-4 text-balance text-center text-3xl">
        {t.suggestTitle}
      </h3>
      <div className="scribble flex flex-col items-center gap-5 rounded-3xl px-4 pt-9 pb-6 sm:px-6">
        <Ball best={best} won={winner !== null} />
        <div
          aria-live="polite"
          className="flex min-h-10 animate-fade flex-col items-center justify-center text-balance text-center"
          key={
            winner
              ? "over"
              : timeLeft !== null
                ? "vote"
                : String(suggestions.length > 0)
          }
        >
          {winner ? (
            <>
              <p className="font-black text-lg">{t.winner(winner.votes)}</p>
              <p className="text-muted">{t.outcome[winner.outcome]}</p>
            </>
          ) : timeLeft !== null ? (
            <p className="flex items-center gap-3 font-bold">
              {t.voteEnds}
              <Clock view={view} />
            </p>
          ) : (
            <p className="text-muted">
              {suggestions.length ? t.voteText : t.suggestText}
            </p>
          )}
        </div>
        {suggestions.length > 0 && (
          <ul className="flex flex-wrap items-center justify-center gap-x-3 gap-y-5">
            {suggestions.map((idea) => (
              <Idea
                idea={idea}
                key={idea.id}
                locale={locale}
                mine={vote === idea.id}
                onVote={() =>
                  move({ type: "vote", id: vote === idea.id ? null : idea.id })
                }
                over={winner !== null}
                view={view}
                won={winner?.id === idea.id}
              />
            ))}
          </ul>
        )}
        {!winner &&
          (full ? (
            <p className="text-muted text-sm">{t.ideasFull}</p>
          ) : (
            <form className="flex w-full max-w-md gap-2.5" onSubmit={suggest}>
              <span className={cn(FIELD_BOX, "min-w-0 flex-1")}>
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
            </form>
          ))}
        {notice}
      </div>
    </section>
  );
};
