"use client";

import { useEffect, useMemo, useState } from "react";
import { Bang, Check } from "@/components/doodles";
import { BADGE, Button, PILL } from "@/components/ui";
import { trackEvent } from "@/features/analytics/client";
import { markerOf } from "@/features/rooms/colors";
import { Avatar } from "@/features/rooms/ui/avatar";
import { dictionaryOf } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { unpackInk } from "../ink";
import type { Drawing } from "../protocol";
import { hostName, type ScreenProps, useMoves } from "./screen";
import { Setup } from "./setup";
import { Sheet } from "./sheet";

const Shown = ({ drawing }: { drawing: Drawing }) => {
  const { name, word, color, avatar, seed, level } = drawing;
  const ink = useMemo(() => unpackInk(drawing.ink), [drawing.ink]);
  return (
    <figure className="flex flex-col gap-2.5">
      <Sheet
        color={markerOf(color)}
        ink={ink}
        label={word ? `${name}: ${word}` : name}
        level={level}
        seed={seed}
      />
      <figcaption className="flex items-center gap-2 px-1">
        <Avatar avatar={avatar} color={color} />
        <span className="font-bold" style={{ color: markerOf(color) }}>
          {name}
        </span>
        {word && <span className="font-black text-xl">{word}</span>}
      </figcaption>
    </figure>
  );
};

/** All drawings and all words: striking in turn, then who drew what. */
export const GuessScreen = (props: ScreenProps) => {
  const { locale, view, room } = props;
  const t = dictionaryOf(locale).ko;
  const { state } = view;
  const { move, busy, notice } = useMoves(room, locale);
  const [picked, setPicked] = useState<number | null>(null);
  const open = state.phase === "reveal";
  const nameOf = (id: string | null | undefined) =>
    [...state.players, ...view.members].find((who) => who.id === id)?.name ??
    t.nobody;
  const { turn } = state;
  const mayStrike =
    state.playing && turn !== null && (turn.id === view.you || turn.open);

  // Struck by someone else meanwhile, or no longer my turn.
  const gone = picked !== null && Boolean(state.table[picked]?.struck);
  useEffect(() => {
    if (gone || !mayStrike) setPicked(null);
  }, [gone, mayStrike]);

  return (
    <div className="flex flex-col gap-8">
      <header>
        <p className="font-bold text-muted text-sm">
          {t.round(state.round, state.rounds)}
        </p>
        <h2 className="mt-1 text-balance text-3xl sm:text-4xl">
          {open ? t.revealTitle(state.mistakes.at(-1) ?? 0) : t.guessTitle}
        </h2>
        {turn && (
          <p aria-live="polite" className="mt-2 text-lg">
            {turn.id === view.you
              ? t.yourTurn
              : turn.open
                ? t.openTurn(nameOf(turn.id))
                : t.theirTurn(nameOf(turn.id))}
          </p>
        )}
      </header>

      <ul className="flex flex-wrap gap-3">
        {state.table.map((entry, id) => {
          const struck = entry.struck !== null;
          if (open) {
            const wrong = struck && entry.by;
            const missed = !struck && !entry.by;
            return (
              <li
                className={cn(
                  "scribble rounded-2xl px-4 py-2.5",
                  wrong && "scribble-bold",
                  !wrong && !missed && "scribble-thin"
                )}
                key={`${id}-${entry.word}`}
              >
                <span className="flex items-center gap-1.5 font-black text-lg">
                  <span className={cn(struck && "line-through decoration-2")}>
                    {entry.word}
                  </span>
                  {wrong && <Bang className="h-5 w-5" />}
                  {struck && !wrong && <Check className="h-5 w-5" />}
                </span>
                <span className="block text-muted text-sm">
                  {nameOf(entry.by)}
                  {wrong && ` · ${t.wrong}`}
                  {struck && !wrong && ` · ${t.right}`}
                  {missed && ` · ${t.missed}`}
                </span>
              </li>
            );
          }
          return (
            <li key={`${id}-${entry.word}`}>
              <button
                aria-pressed={picked === id}
                className={cn(
                  PILL,
                  "px-5 py-2.5 text-lg",
                  struck && "scribble-thin line-through opacity-45",
                  (!mayStrike || struck || entry.mine) && "pointer-events-none"
                )}
                disabled={!mayStrike || struck || entry.mine}
                onClick={() => setPicked(picked === id ? null : id)}
                type="button"
              >
                {entry.word}
                {entry.mine && <span className={BADGE}>{t.yours}</span>}
              </button>
            </li>
          );
        })}
      </ul>

      {(picked !== null || open || notice) && (
        <div className="flex flex-col items-start gap-3">
          {picked !== null && state.table[picked] && (
            <Button
              disabled={busy}
              onClick={() => move({ type: "strike", id: picked })}
              size="lg"
            >
              {t.strike(state.table[picked].word)}
            </Button>
          )}
          {open &&
            (view.host === view.you ? (
              <Button
                disabled={busy}
                onClick={async () => {
                  const last = state.round === state.rounds;
                  if (!(await move({ type: "next" })) && last) {
                    trackEvent("game-finished");
                  }
                }}
                size="lg"
              >
                {state.round < state.rounds ? t.next : t.finish}
              </Button>
            ) : (
              <p className="text-muted">{t.waitNext(hostName(view))}</p>
            ))}
          {notice}
        </div>
      )}

      <div className="grid gap-x-6 gap-y-8 md:grid-cols-2">
        {state.drawings.map((drawing) => (
          <Shown drawing={drawing} key={drawing.id} />
        ))}
      </div>
      {open && state.round < state.rounds && (
        <section className="flex flex-col gap-8">
          <span aria-hidden="true" className="scribble-rule" />
          <p className="font-bold text-muted text-sm">{t.nextCard}</p>
          <Setup {...props} />
        </section>
      )}
    </div>
  );
};
