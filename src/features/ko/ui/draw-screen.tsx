"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check } from "@/components/doodles";
import { Button, Notice } from "@/components/ui";
import { markerOf } from "@/features/rooms/colors";
import { Avatar } from "@/features/rooms/ui/avatar";
import { dictionaryOf } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { type Ink, packInk, unpackInk } from "../ink";
import { DockAction } from "./dock";
import { useSeconds } from "./pace";
import { Pad } from "./pad";
import { type ScreenProps, useMoves } from "./screen";
import { Sheet, useCard } from "./sheet";

/** How long after a stroke the drawing goes to the server. */
const SAVE_MS = 1200;

/** One's own card, word and pen – anew for each round. */
const Drawing = ({ locale, view, room }: ScreenProps) => {
  const t = dictionaryOf(locale).ko;
  const { state } = view;
  const { seed, level } = state.card;
  const { move, busy, notice } = useMoves(room, locale);
  const card = useCard(seed);
  const [ink, setInk] = useState<Ink>(() => unpackInk(state.ink));
  const saved = useRef(ink);
  const me = state.players.find((player) => player.id === view.you);
  const color = markerOf(me?.color ?? 0);
  const done = Boolean(me?.done);

  // Kept on the server while drawing: a reload finds it, and it counts when
  // the host goes on without waiting.
  const { play } = room;
  useEffect(() => {
    if (done || saved.current === ink) return;
    const timer = setTimeout(() => {
      saved.current = ink;
      play({ type: "ink", ink: packInk(ink) });
    }, SAVE_MS);
    return () => clearTimeout(timer);
  }, [ink, done, play]);

  // Not a stroke yet, but a hand on the mouse or the screen: not asleep.
  useEffect(() => {
    const events = ["pointerdown", "pointermove", "keydown"] as const;
    const stop = () => {
      for (const name of events) window.removeEventListener(name, here);
    };
    const here = () => {
      stop();
      play({ type: "here" });
    };
    for (const name of events) window.addEventListener(name, here);
    return stop;
  }, [play]);

  // The time is up: the last strokes go at once.
  const up = useSeconds(view) === 0;
  useEffect(() => {
    if (!up || done || saved.current === ink) return;
    saved.current = ink;
    play({ type: "ink", ink: packInk(ink) });
  }, [up, ink, done, play]);

  return (
    // Beside the word the card is as big as lets it, its tools and the bar
    // below (Docked) be seen at once.
    <div className="grid items-start gap-x-8 gap-y-5 lg:grid-cols-[minmax(0,max(28rem,(100dvh-19.75rem)*4/3))_minmax(17rem,1fr)] lg:grid-rows-[auto_1fr] lg:gap-y-7">
      <p className="max-lg:flex max-lg:flex-wrap max-lg:items-baseline max-lg:gap-x-2.5 lg:col-start-2">
        <span className="block font-bold text-muted">{t.draw}</span>
        <span className="scribble-underline inline-block text-balance font-black text-4xl tracking-tight">
          {state.word}
        </span>
      </p>
      <div className="lg:col-start-1 lg:row-span-2 lg:row-start-1">
        {done ? (
          <Sheet
            color={color}
            ink={ink}
            label={t.yourCard}
            level={level}
            seed={seed}
          />
        ) : (
          card && (
            <Pad
              card={card}
              color={color}
              level={level}
              locale={locale}
              onInk={setInk}
              start={ink}
            />
          )
        )}
      </div>
      {done && (
        <div className="animate-pop-in lg:col-start-2">
          <Notice tone="success">{t.waiting}</Notice>
        </div>
      )}
      <DockAction notice={notice}>
        {done ? (
          <Button
            disabled={busy}
            key="undone"
            onClick={() => move({ type: "undone" })}
            variant="plain"
          >
            {t.undone}
          </Button>
        ) : (
          <Button
            disabled={busy || !ink.size}
            key="done"
            onClick={() => move({ type: "done", ink: packInk(ink) })}
            variant="go"
          >
            {t.done}
          </Button>
        )}
      </DockAction>
    </div>
  );
};

/** Everyone draws. */
export const DrawScreen = (props: ScreenProps) => {
  const { locale, view, room } = props;
  const t = dictionaryOf(locale).ko;
  const { state } = view;
  const { move, busy, notice } = useMoves(room, locale);
  const some = useMemo(
    () => state.players.some((player) => player.done),
    [state.players]
  );
  return (
    <div className="flex flex-col gap-8">
      {state.playing ? (
        <Drawing {...props} key={state.round} />
      ) : (
        <Notice>{t.late}</Notice>
      )}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <ul className="flex flex-wrap gap-x-5 gap-y-2">
          {state.players.map((player) => (
            <li
              className="flex items-center gap-1.5 font-bold text-sm"
              key={player.id}
            >
              <Avatar
                avatar={player.avatar}
                className={cn(!player.done && "boil")}
                color={player.color}
              />
              {player.name}
              {player.done && <Check className="h-5 w-5" />}
            </li>
          ))}
        </ul>
        {view.host === view.you && some && (
          <Button
            disabled={busy}
            onClick={() => move({ type: "go" })}
            size="sm"
            variant="ghost"
          >
            {t.go}
          </Button>
        )}
      </div>
      {notice}
    </div>
  );
};
