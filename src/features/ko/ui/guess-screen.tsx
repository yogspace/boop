"use client";

import { m } from "motion/react";
import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Bang, Check } from "@/components/doodles";
import { SPRING } from "@/components/motion";
import { BADGE, Button, PILL } from "@/components/ui";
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
import { DockAction } from "./dock";
import { type ScreenProps, useMoves } from "./screen";
import { NextCard } from "./setup";
import { Sheet } from "./sheet";
import { Order } from "./turn";

/**
 * How wide the solved drawings get below the words: as wide as lets all of
 * them be seen at once above the bar (Docked), whatever the window's height.
 */
const fitted = (count: number, words: number) => {
  const columns = count <= 4 ? count : count <= 6 ? 3 : 4;
  const rows = Math.ceil(count / columns);
  // What is above and below them, the words' lines (some five fit in one),
  // and a caption with the gaps around it.
  const above = 15.5 + Math.ceil(words / 5) * 4.5;
  const height = `(100dvh - ${above}rem) / ${rows} - 3.75rem`;
  return {
    "--columns": columns,
    // Half a screen wide there is no room for four.
    "--few": Math.min(columns, 3),
    "--fit": `max(38rem, (${height}) * ${((columns * 4) / 3).toFixed(3)} + ${columns - 1}rem)`,
  } as CSSProperties;
};

const Shown = ({
  drawing,
  at,
  open,
}: {
  drawing: Drawing;
  at: number;
  /** Solved: smaller, with its word. */
  open: boolean;
}) => {
  const { name, word, color, avatar, seed, level, angle } = drawing;
  const ink = useMemo(() => unpackInk(drawing.ink), [drawing.ink]);
  const field = `drawing-${drawing.id}`;
  const who = usePointed(field);
  return (
    <m.figure
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      className="flex flex-col gap-2.5"
      initial={{ opacity: 0, y: 60, rotate: at % 2 ? 4 : -4 }}
      layout
      layoutDependency={open}
      transition={{ ...SPRING.bouncy, delay: 0.15 + at * 0.09 }}
    >
      <LiveField at={field} style={pointedStyle(who)}>
        <Sheet
          angle={angle}
          className={cn(open && "rounded-[18px]")}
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
        <span className={cn("min-w-0", open && "text-sm leading-tight")}>
          <span className="block font-bold" style={{ color: markerOf(color) }}>
            {name}
          </span>
          {word && (
            <span className="wrap-break-word block font-black text-base leading-tight">
              {word}
            </span>
          )}
        </span>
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
  // Counting down to the next round, what this one was stays in view.
  const open = state.phase !== "guess";
  const next = open && state.round < state.rounds;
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
    <div className={cn("flex flex-col", open ? "gap-5" : "gap-8")}>
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h2
          className="animate-pop-in text-balance text-3xl sm:text-4xl"
          key={String(open)}
        >
          {!open
            ? t.guessTitle
            : state.table.length
              ? t.revealTitle(state.mistakes.at(-1) ?? 0)
              : t.repeatTitle}
        </h2>
        <Order {...props} />
        {turn?.open && (
          <p className="w-full text-muted">{t.openTurn(nameOf(turn.id))}</p>
        )}
      </header>

      <DockAction notice={notice}>
        {picked !== null && state.table[picked] && (
          <Button
            disabled={busy}
            onClick={() => move({ type: "strike", id: picked })}
            variant="danger"
          >
            <span className="animate-boop" key={picked}>
              {t.strike(state.table[picked].word)}
            </span>
          </Button>
        )}
        {state.phase === "reveal" && view.host === view.you && (
          <Button
            disabled={busy}
            onClick={() => move({ type: "next" })}
            variant="go"
          >
            {state.round < state.rounds ? t.next : t.finish}
          </Button>
        )}
      </DockAction>

      <div
        className={cn(
          "grid grid-cols-1",
          open ? "gap-x-8 gap-y-6" : "gap-y-8",
          next && "md:grid-cols-[minmax(0,1fr)_18rem] md:grid-rows-[auto_1fr]"
        )}
      >
        <ul
          className={cn(
            "flex flex-wrap gap-x-3",
            // Room for the faces of who is looking (Lookers).
            open ? "gap-y-4.5" : "gap-y-9 pt-3"
          )}
        >
          {state.table.map((entry, id) => {
            const struck = entry.struck !== null;
            const by = state.players.find(
              ({ id: who }) => who === entry.struck
            );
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
                <Avatar
                  avatar={by.avatar}
                  className="h-7 w-7"
                  color={by.color}
                />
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
                    "scribble animate-pop-in rounded-2xl px-3.5 py-1.5",
                    wrong && "scribble-bold scribble-wrong animate-wiggle",
                    struck && !wrong && "scribble-right",
                    missed && "scribble-sun",
                    !wrong && !missed && "scribble-thin"
                  )}
                  id={id}
                  key={`solved-${id}-${entry.word}`}
                >
                  <span className="flex items-center gap-1.5 font-black">
                    {thrower}
                    {word}
                    {wrong && <Bang className="h-4 w-4" />}
                    {struck && !wrong && <Check className="h-4 w-4" />}
                  </span>
                  <span className="block text-muted text-xs">
                    {entry.by
                      ? t.drawnBy(nameOf(entry.by))
                      : struck
                        ? t.right
                        : t.missed}
                    {/* To see, it is red and struck out. */}
                    {wrong && <span className="sr-only">, {t.wrong}</span>}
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
        {state.drawings.length > 0 && (
          // On a phone last: there the drawings are what one scrolls to.
          <div
            className={cn(
              "grid max-md:order-1",
              open
                ? "grid-cols-2 gap-4 md:grid-cols-[repeat(var(--few),minmax(0,1fr))] lg:max-w-(--fit) lg:grid-cols-[repeat(var(--columns),minmax(0,1fr))]"
                : "gap-x-6 gap-y-8 md:grid-cols-2"
            )}
            style={fitted(state.drawings.length, state.table.length)}
          >
            {state.drawings.map((drawing, at) => (
              <Shown at={at} drawing={drawing} key={drawing.id} open={open} />
            ))}
          </div>
        )}
        {next && (
          <NextCard
            {...props}
            className="animate-pop-in md:col-start-2 md:row-span-2 md:row-start-1 md:self-start"
          />
        )}
      </div>
    </div>
  );
};
