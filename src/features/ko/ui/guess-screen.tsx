"use client";

import { m } from "motion/react";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import { Bang, Check } from "@/components/doodles";
import { SPRING } from "@/components/motion";
import { BADGE, Button, Card, PILL } from "@/components/ui";
import { markerOf } from "@/features/rooms/colors";
import { Avatar } from "@/features/rooms/ui/avatar";
import {
  LiveField,
  Lookers,
  pointedStyle,
  usePointed,
} from "@/features/rooms/ui/pointers";
import { dictionaryOf } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { unpackInk } from "../ink";
import type { Drawing } from "../protocol";
import { type ScreenProps, useMoves } from "./screen";
import { Setup } from "./setup";
import { Sheet } from "./sheet";
import { TurnBanner } from "./turn";
import { WordChoice } from "./word-choice";

const Shown = ({ drawing, at }: { drawing: Drawing; at: number }) => {
  const { name, word, color, avatar, seed, level } = drawing;
  const ink = useMemo(() => unpackInk(drawing.ink), [drawing.ink]);
  const field = `drawing-${drawing.id}`;
  const who = usePointed(field);
  return (
    <m.figure
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      className="flex flex-col gap-2.5"
      initial={{ opacity: 0, y: 60, rotate: at % 2 ? 4 : -4 }}
      transition={{ ...SPRING.bouncy, delay: 0.15 + at * 0.09 }}
    >
      <LiveField at={field} style={pointedStyle(who)}>
        <Sheet
          color={markerOf(color)}
          draws={450 + at * 250}
          ink={ink}
          label={word ? `${name}: ${word}` : name}
          level={level}
          seed={seed}
        />
      </LiveField>
      <figcaption className="flex items-center gap-2 px-1">
        <Avatar avatar={avatar} color={color} />
        <span className="font-bold" style={{ color: markerOf(color) }}>
          {name}
        </span>
        {word && <span className="font-black text-xl">{word}</span>}
      </figcaption>
    </m.figure>
  );
};

/** A word on the table, with the faces of whoever is looking at it. */
const Tile = ({
  id,
  picked,
  fill,
  className,
  children,
}: {
  id: number;
  picked?: boolean;
  /** Highlighted in the colors of who is at it, not only framed. */
  fill?: boolean;
  className?: string;
  children: ReactNode;
}) => {
  const at = `word-${id}`;
  const who = usePointed(at);
  return (
    <li
      className={cn("relative", className)}
      data-point={at}
      style={{
        animationDelay: `${id * 45}ms`,
        // One's own pick stays black.
        ...(!picked && pointedStyle(who, fill)),
      }}
    >
      {children}
      <Lookers who={who} />
    </li>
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
  const nameOf = (id: string) =>
    [...state.players, ...view.members].find((who) => who.id === id)?.name ??
    "";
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
        <h2 className="text-balance text-3xl sm:text-4xl">
          {!open
            ? t.guessTitle
            : state.table.length
              ? t.revealTitle(state.mistakes.at(-1) ?? 0)
              : t.repeatTitle}
        </h2>
      </header>
      <TurnBanner {...props} />

      <ul
        className={cn(
          "flex flex-wrap gap-x-3",
          // Room for the faces of who is looking (Lookers).
          open ? "gap-y-5" : "gap-y-9 pt-3"
        )}
      >
        {state.table.map((entry, id) => {
          const struck = entry.struck !== null;
          const by = state.players.find(({ id: who }) => who === entry.struck);
          const word = (
            <span className="relative">
              {entry.word}
              {struck && (
                <span
                  aria-hidden="true"
                  className="-inset-x-1 absolute top-[48%] h-1 origin-left animate-strike rounded-full bg-muted"
                  style={{ background: by && markerOf(by.color) }}
                />
              )}
            </span>
          );
          /** Who threw it out. */
          const thrower = by ? (
            <span className="flex animate-boop" title={t.struckBy(by.name)}>
              <Avatar avatar={by.avatar} className="h-7 w-7" color={by.color} />
              <span className="sr-only">{t.struckBy(by.name)}</span>
            </span>
          ) : (
            struck && <span className={BADGE}>{t.chance}</span>
          );
          if (open) {
            const wrong = struck && entry.by;
            const missed = !struck && !entry.by;
            return (
              <Tile
                className={cn(
                  "scribble rounded-2xl px-4 py-2.5",
                  wrong && "scribble-bold scribble-wrong animate-wiggle",
                  struck && !wrong && "scribble-right",
                  missed && "scribble-sun",
                  !wrong && !missed && "scribble-thin"
                )}
                id={id}
                key={`${id}-${entry.word}`}
              >
                <span className="flex items-center gap-2 font-black text-lg">
                  {thrower}
                  {word}
                  {wrong && <Bang className="h-5 w-5" />}
                  {struck && !wrong && <Check className="h-5 w-5" />}
                </span>
                <span className="block text-muted text-sm">
                  {entry.by ? t.drawnBy(nameOf(entry.by)) : t.notDrawn}
                  {wrong && ` · ${t.wrong}`}
                  {struck && !wrong && ` · ${t.right}`}
                  {missed && ` · ${t.missed}`}
                </span>
              </Tile>
            );
          }
          return (
            <Tile
              className="animate-pop-in"
              fill
              id={id}
              key={`${id}-${entry.word}`}
              picked={picked === id}
            >
              <button
                aria-pressed={picked === id}
                className={cn(
                  PILL,
                  "px-5 py-2.5 text-lg",
                  (struck || !mayStrike) && "scribble-thin",
                  struck && "text-muted",
                  (!mayStrike || struck || entry.mine) && "cursor-default"
                )}
                disabled={!mayStrike || struck || entry.mine}
                onClick={() => setPicked(picked === id ? null : id)}
                type="button"
              >
                {thrower}
                {word}
                {entry.mine && <span className={BADGE}>{t.yours}</span>}
              </button>
            </Tile>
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
              variant="danger"
            >
              {t.strike(state.table[picked].word)}
            </Button>
          )}
          {open && view.host === view.you && (
            <Button
              disabled={busy}
              onClick={() => move({ type: "next" })}
              size="lg"
              variant="go"
            >
              {state.round < state.rounds ? t.next : t.finish}
            </Button>
          )}
          {notice}
        </div>
      )}

      <div className="grid gap-x-6 gap-y-8 md:grid-cols-2">
        {state.drawings.map((drawing, at) => (
          <Shown at={at} drawing={drawing} key={drawing.id} />
        ))}
      </div>
      {open && state.round < state.rounds && (
        <section className="flex flex-col gap-8">
          <span aria-hidden="true" className="scribble-rule" />
          <p className="font-bold text-muted text-sm">{t.nextCard}</p>
          <Card className="scribble-sun max-w-md p-5">
            <WordChoice {...props} />
          </Card>
          <Setup {...props} />
        </section>
      )}
    </div>
  );
};
