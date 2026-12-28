"use client";

import {
  type PointerEvent,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { PILL } from "@/components/ui";
import type { Locale } from "@/i18n/config";
import { dictionaryOf } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { CARD, type Card, type Level } from "../card";
import { type Ink, penFor, type Spot } from "../ink";
import { CardArt, Paper } from "./sheet";

type Window = { x: number; y: number; zoom: number };

const WHOLE: Window = { x: 0, y: 0, zoom: 1 };
const MAX_ZOOM = 4;

/** The part of the card shown – never past its edges. */
const within = ({ x, y, zoom }: Window): Window => {
  const z = Math.max(1, Math.min(MAX_ZOOM, zoom));
  return {
    zoom: z,
    x: Math.max(0, Math.min(CARD.width * (1 - 1 / z), x)),
    y: Math.max(0, Math.min(CARD.height * (1 - 1 / z), y)),
  };
};

type Stroke = {
  /** The ink before – what undo and a pinch go back to. */
  before: Set<number>;
  at: Spot;
  on: number | null;
  moved: boolean;
};

/**
 * The card to draw on. The pen inks the line that runs its way, the eraser
 * takes pieces off; two fingers zoom and move the card. `onInk` after every
 * stroke.
 */
export const Pad = ({
  locale,
  card,
  level,
  color,
  start,
  onInk,
}: {
  locale: Locale;
  card: Card;
  level: Level;
  color: string;
  /** What is drawn already – read once. */
  start: Ink;
  onInk: (ink: Ink) => void;
}) => {
  const t = dictionaryOf(locale).ko;
  const [tool, setTool] = useState<"pen" | "eraser">("pen");
  const [shown, setShown] = useState(WHOLE);
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  const ink = useRef<Set<number>>(null as unknown as Set<number>);
  ink.current ??= new Set(start);
  const history = useRef<Set<number>[]>([]);
  const stroke = useRef<Stroke | null>(null);
  const fingers = useRef(new Map<number, Spot>());
  const svg = useRef<SVGSVGElement>(null);
  const pen = useMemo(() => penFor(card, level), [card, level]);

  /** Where a pointer is on the card, and how big a screen pixel is there. */
  const spotOf = (event: { clientX: number; clientY: number }) => {
    const box = (svg.current as SVGSVGElement).getBoundingClientRect();
    const unit = CARD.width / shown.zoom / box.width;
    return {
      x: shown.x + (event.clientX - box.left) * unit,
      y: shown.y + (event.clientY - box.top) * unit,
      unit,
    };
  };

  const commit = (before: Set<number>) => {
    history.current.push(before);
    if (history.current.length > 60) history.current.shift();
    onInk(new Set(ink.current));
    redraw();
  };

  const down = (event: PointerEvent) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    svg.current?.setPointerCapture(event.pointerId);
    fingers.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });
    if (fingers.current.size > 1) {
      // A second finger: this was never meant to be a stroke.
      if (stroke.current) ink.current = stroke.current.before;
      stroke.current = null;
      redraw();
      return;
    }
    stroke.current = {
      before: new Set(ink.current),
      at: spotOf(event),
      on: null,
      moved: false,
    };
  };

  const pinch = (id: number, to: Spot) => {
    const other = [...fingers.current].find(([key]) => key !== id)?.[1];
    const from = fingers.current.get(id);
    const box = svg.current?.getBoundingClientRect();
    if (!other || !from || !box) return;
    const spread = (a: Spot) =>
      Math.max(20, Math.hypot(a.x - other.x, a.y - other.y));
    const middle = (a: Spot) => ({
      x: (a.x + other.x) / 2 - box.left,
      y: (a.y + other.y) / 2 - box.top,
    });
    const [was, now] = [middle(from), middle(to)];
    setShown((old) => {
      const zoom = Math.max(
        1,
        Math.min(MAX_ZOOM, (old.zoom * spread(to)) / spread(from))
      );
      const unit = CARD.width / box.width;
      // What was between the fingers stays there.
      return within({
        zoom,
        x: old.x + (was.x * unit) / old.zoom - (now.x * unit) / zoom,
        y: old.y + (was.y * unit) / old.zoom - (now.y * unit) / zoom,
      });
    });
  };

  const move = (event: PointerEvent) => {
    if (!fingers.current.has(event.pointerId)) return;
    const finger = { x: event.clientX, y: event.clientY };
    if (fingers.current.size > 1) pinch(event.pointerId, finger);
    fingers.current.set(event.pointerId, finger);
    const now = stroke.current;
    if (!now) return;
    const events = event.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const each of events.length ? events : [event.nativeEvent]) {
      const { unit, ...to } = spotOf(each);
      // Too short a way has no direction yet.
      if (Math.hypot(to.x - now.at.x, to.y - now.at.y) < 5) continue;
      now.moved = true;
      if (tool === "pen") {
        now.on = pen.draw(
          ink.current,
          now.at,
          to,
          Math.max(20, 14 * unit),
          now.on
        );
      } else pen.erase(ink.current, now.at, to, Math.max(14, 10 * unit));
      now.at = to;
    }
    redraw();
  };

  const up = (event: PointerEvent) => {
    fingers.current.delete(event.pointerId);
    const now = stroke.current;
    if (!now) return;
    stroke.current = null;
    if (event.type === "pointercancel") {
      ink.current = now.before;
      redraw();
      return;
    }
    if (!now.moved) {
      const { unit } = spotOf(event);
      if (tool === "pen") pen.dot(ink.current, now.at, Math.max(16, 12 * unit));
      else {
        const next = { x: now.at.x + 0.1, y: now.at.y };
        pen.erase(ink.current, now.at, next, Math.max(14, 10 * unit));
      }
    }
    const { before } = now;
    const same =
      before.size === ink.current.size &&
      [...before].every((piece) => ink.current.has(piece));
    if (!same) commit(before);
  };

  const undo = () => {
    const before = history.current.pop();
    if (!before) return;
    ink.current = before;
    onInk(new Set(before));
    redraw();
  };

  const clear = () => {
    if (!ink.current.size) return;
    const before = ink.current;
    ink.current = new Set();
    commit(before);
  };

  return (
    <div className="flex flex-col gap-4">
      <Paper>
        <svg
          aria-label={t.padLabel}
          className={cn(
            "h-full w-full touch-none select-none rounded-[inherit]",
            tool === "pen" ? "cursor-crosshair" : "cursor-cell"
          )}
          onPointerCancel={up}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          ref={svg}
          role="img"
          viewBox={`${shown.x} ${shown.y} ${CARD.width / shown.zoom} ${CARD.height / shown.zoom}`}
        >
          <CardArt card={card} color={color} ink={ink.current} level={level} />
        </svg>
      </Paper>
      <div className="flex flex-wrap gap-2.5">
        <button
          aria-pressed={tool === "pen"}
          className={PILL}
          onClick={() => setTool("pen")}
          type="button"
        >
          {t.pen}
        </button>
        <button
          aria-pressed={tool === "eraser"}
          className={PILL}
          onClick={() => setTool("eraser")}
          type="button"
        >
          {t.eraser}
        </button>
        <button
          className={cn(PILL, "disabled:opacity-40")}
          disabled={!history.current.length}
          onClick={undo}
          type="button"
        >
          {t.undo}
        </button>
        <button
          className={cn(PILL, "disabled:opacity-40")}
          disabled={!ink.current.size}
          onClick={clear}
          type="button"
        >
          {t.clear}
        </button>
        {shown.zoom > 1 && (
          <button
            className={PILL}
            onClick={() => setShown(WHOLE)}
            type="button"
          >
            {t.zoomOut}
          </button>
        )}
      </div>
    </div>
  );
};
