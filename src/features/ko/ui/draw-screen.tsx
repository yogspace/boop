"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { Check } from "@/components/doodles";
import { Button, Notice } from "@/components/ui";
import { markerOf } from "@/features/rooms/colors";
import { Avatar } from "@/features/rooms/ui/avatar";
import { dictionaryOf } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { angleOf } from "../card";
import { type Ink, packInk, unpackInk } from "../ink";
import { DockAction } from "./dock";
import { useSeconds } from "./pace";
import { Pad } from "./pad";
import { type ScreenProps, useMoves } from "./screen";
import { Sheet, useCard } from "./sheet";

/** How long after a stroke the drawing goes to the server. */
const SAVE_MS = 1200;

type Drawn = { ink: Ink; angle: number };
/** As the server wants it. */
const packed = ({ ink, angle }: Drawn) => ({
  ink: packInk(ink),
  angle: angleOf(angle),
});

/** One's own card, word and pen – anew for each round. */
const Drawing = ({
  locale,
  view,
  room,
  children,
}: ScreenProps & { children: ReactNode }) => {
  const t = dictionaryOf(locale).ko;
  const { state } = view;
  const { seed, level } = state.card;
  const { move, busy, notice } = useMoves(room, locale);
  const card = useCard(seed);
  const [drawn, setDrawn] = useState<Drawn>(() => ({
    ink: unpackInk(state.ink),
    angle: state.angle,
  }));
  const saved = useRef(drawn);
  const me = state.players.find((player) => player.id === view.you);
  const color = markerOf(me?.color ?? 0);
  const done = Boolean(me?.done);

  // Kept on the server while drawing: a reload finds it, and it counts when
  // the host goes on without waiting.
  const { play } = room;
  useEffect(() => {
    if (done || saved.current === drawn) return;
    const timer = setTimeout(() => {
      saved.current = drawn;
      play({ type: "ink", ...packed(drawn) });
    }, SAVE_MS);
    return () => clearTimeout(timer);
  }, [drawn, done, play]);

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
    if (!up || done || saved.current === drawn) return;
    saved.current = drawn;
    play({ type: "ink", ...packed(drawn) });
  }, [up, drawn, done, play]);

  return (
    // Above all the word. The card is as big as lets it and the bar below
    // (Docked) be seen at once, in the middle of the page as long as there is
    // room to its right, too; its tools are beside it, on a phone below.
    <div className="grid items-start gap-x-8 gap-y-5 lg:grid-cols-[10.5rem_minmax(0,var(--card))] lg:justify-center lg:pr-[clamp(0rem,100%-12.5rem-var(--card),12.5rem)] lg:[--card:max(24rem,(100dvh-21.5rem)*4/3)]">
      <p className="flex flex-col items-center text-center lg:col-start-2">
        <span className="font-bold text-muted">{t.draw}</span>
        <span className="scribble-underline inline-block text-balance font-black text-4xl tracking-tight">
          {state.word}
        </span>
      </p>
      {done ? (
        <Sheet
          angle={drawn.angle}
          className="lg:col-start-2 lg:row-start-2"
          color={color}
          ink={drawn.ink}
          label={t.yourCard}
          level={level}
          seed={seed}
        />
      ) : (
        card && (
          <Pad
            angle={drawn.angle}
            card={card}
            color={color}
            level={level}
            locale={locale}
            onAngle={(angle) => setDrawn((old) => ({ ...old, angle }))}
            onInk={(ink) => setDrawn((old) => ({ ...old, ink }))}
            start={drawn.ink}
          >
            {children}
          </Pad>
        )
      )}
      {done && (
        <div className="flex animate-pop-in flex-col gap-5 lg:col-start-1 lg:row-start-2">
          <Notice tone="success">{t.waiting}</Notice>
          {children}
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
            disabled={busy || !drawn.ink.size}
            key="done"
            onClick={() => move({ type: "done", ...packed(drawn) })}
            variant="go"
          >
            {t.done}
          </Button>
        )}
      </DockAction>
    </div>
  );
};

/** Who is done already – and for the host, going on without the others. */
const Progress = ({ locale, view, room }: ScreenProps) => {
  const t = dictionaryOf(locale).ko;
  const { players } = view.state;
  const { move, busy, notice } = useMoves(room, locale);
  return (
    <div className="flex w-full flex-wrap items-center gap-x-6 gap-y-3 pt-3 lg:flex-col lg:items-start lg:pt-0">
      <ul className="flex flex-wrap gap-x-5 gap-y-2 lg:flex-col">
        {players.map((player) => (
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
            {player.done && <Check className="h-5 w-5 animate-boop" />}
          </li>
        ))}
      </ul>
      {view.host === view.you && players.some(({ done }) => done) && (
        <Button
          className="animate-pop-in"
          disabled={busy}
          onClick={() => move({ type: "go" })}
          size="sm"
          variant="plain"
        >
          {t.go}
        </Button>
      )}
      {notice}
    </div>
  );
};

/** Everyone draws. */
export const DrawScreen = (props: ScreenProps) => {
  const { playing, round } = props.view.state;
  return playing ? (
    <Drawing {...props} key={round}>
      <Progress {...props} />
    </Drawing>
  ) : (
    <div className="flex flex-col gap-8">
      <Notice>{dictionaryOf(props.locale).ko.late}</Notice>
      <Progress {...props} />
    </div>
  );
};
