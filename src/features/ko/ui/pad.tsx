"use client";

import { useReducedMotion } from "motion/react";
import {
  type PointerEvent,
  type ReactNode,
  useEffect,
  useId,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import {
  Eraser,
  Move,
  Pencil,
  Trash,
  TurnLeft,
  TurnRight,
  Undo,
  ZoomIn,
  ZoomOut,
} from "@/components/doodles";
import { PILL, ROUND_BUTTON } from "@/components/ui";
import type { Locale } from "@/i18n/config";
import { dictionaryOf } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { angleOf, CARD, type Card, type Level, TURN, turned } from "../card";
import { type Ink, inkPath, penFor, type Spot } from "../ink";
import { Loupe, type LoupeHandle } from "./loupe";
import { CardArt, CUT, Paper, turnBy } from "./sheet";

type Window = { x: number; y: number; zoom: number };

const WHOLE: Window = { x: 0, y: 0, zoom: 1 };
const MAX_ZOOM = 4;
/** What the buttons do at a time. */
const ZOOM_STEP = 1.5;

/** The part of the card shown – never past its edges. */
const within = ({ x, y, zoom }: Window): Window => {
  const z = Math.max(1, Math.min(MAX_ZOOM, zoom));
  return {
    zoom: z,
    x: Math.max(0, Math.min(CARD.width * (1 - 1 / z), x)),
    y: Math.max(0, Math.min(CARD.height * (1 - 1 / z), y)),
  };
};

/** The part shown goes along as the card turns under it. */
const along = (old: Window, degrees: number): Window => {
  if (old.zoom === 1) return old;
  const width = CARD.width / old.zoom;
  const height = CARD.height / old.zoom;
  const to = turned(degrees)(old.x + width / 2, old.y + height / 2);
  return within({ ...old, x: to.x - width / 2, y: to.y - height / 2 });
};
/** How quickly it turns: most of the way in twice this time (ms). */
const TURN_MS = 70;

const ICON = "h-5 w-5 shrink-0";
/** A tool's name: beside the card there is room for it, below it isn't. */
const NAME = "max-lg:sr-only";
/** What one turns or zooms with: a button for less, how much, one for more. */
const DIAL = "flex items-center gap-1 lg:justify-between";
const AMOUNT =
  "min-w-11 text-center font-bold text-sm tabular-nums lg:min-w-14";
const OFF = "disabled:pointer-events-none disabled:opacity-40";

/**
 * How far from a line pen and eraser still reach it: so many pixels on the
 * screen – a finger is less exact than a mouse – so closer up it is exact.
 */
const REACH = { mouse: 8, touch: 9, eraser: 9 };
export const reachOf = (event: { pointerType: string }, unit: number) =>
  unit * (event.pointerType === "touch" ? REACH.touch : REACH.mouse);

/** What a hovering mouse shows: where the pen would draw, the eraser rub. */
type Aim = { at: Spot; pieces: Ink; radius: number };

type Stroke = {
  /** The ink before – what undo and a pinch go back to. */
  before: Set<number>;
  at: Spot;
  on: number | null;
  moved: boolean;
};

/**
 * The card to draw on. The pen inks the line that runs its way, the eraser
 * takes pieces off. Closer with two fingers, the buttons or the wheel with
 * Ctrl (which is also a trackpad's pinch); then the wheel, the wheel's button
 * or the hand moves the card. Two buttons turn it, with all that is drawn on
 * it. Under a finger a loupe helps. `onInk` after every stroke.
 *
 * Two parts for the grid around it (draw-screen.tsx): the card and its tools.
 */
export const Pad = ({
  locale,
  card,
  level,
  color,
  start,
  onInk,
  angle,
  onAngle,
  children,
}: {
  locale: Locale;
  card: Card;
  level: Level;
  color: string;
  /** What is drawn already – read once. */
  start: Ink;
  onInk: (ink: Ink) => void;
  /** Goes on beyond a full turn, so that it always turns the short way. */
  angle: number;
  onAngle: (angle: number) => void;
  /** What comes below the tools. */
  children?: ReactNode;
}) => {
  const t = dictionaryOf(locale).ko;
  const [picked, setTool] = useState<"pen" | "eraser" | "hand">("pen");
  const [shown, setShown] = useState(WHOLE);
  // The whole card can't be moved.
  const tool = picked === "hand" && shown.zoom === 1 ? "pen" : picked;
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  const ink = useRef<Set<number>>(null as unknown as Set<number>);
  ink.current ??= new Set(start);
  const history = useRef<Set<number>[]>([]);
  const stroke = useRef<Stroke | null>(null);
  const fingers = useRef(new Map<number, Spot>());
  const svg = useRef<SVGSVGElement>(null);
  /** Where the hand has the card. */
  const held = useRef<Spot | null>(null);
  /** The mouse hovers here – and what it would do. */
  const [aim, setAim] = useState<Aim | null>(null);
  const loupe = useRef<LoupeHandle>(null);
  const [touched, setTouched] = useState(false);
  const artId = useId();
  const pen = useMemo(() => penFor(card, level, angle), [card, level, angle]);
  /** Where the card is on its way to its angle. */
  const [seen, setSeen] = useState(angle);
  const at = useRef(angle);
  const still = useReducedMotion();
  useEffect(() => {
    let frame = 0;
    let before = performance.now();
    const step = (now: number) => {
      const rest = angle - at.current;
      const there = still || Math.abs(rest) < 0.1;
      const passed = Math.max(0, now - before);
      const by = there ? rest : rest * (1 - Math.exp(-passed / TURN_MS));
      before = now;
      at.current = there ? angle : at.current + by;
      setSeen(at.current);
      setShown((old) => along(old, by));
      if (!there) frame = requestAnimationFrame(step);
    };
    if (at.current !== angle) frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [angle, still]);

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

  /** So many times closer, around a point on the screen or the middle. */
  const zoomBy = (factor: number, at?: { clientX: number; clientY: number }) =>
    setShown((old) => {
      const box = svg.current?.getBoundingClientRect();
      if (!box) return old;
      const zoom = Math.max(1, Math.min(MAX_ZOOM, old.zoom * factor));
      const fx = at ? (at.clientX - box.left) / box.width : 0.5;
      const fy = at ? (at.clientY - box.top) / box.height : 0.5;
      const less = 1 / old.zoom - 1 / zoom;
      return within({
        zoom,
        x: old.x + fx * CARD.width * less,
        y: old.y + fy * CARD.height * less,
      });
    });

  /** The card along with the hand, by so many pixels. */
  const moveBy = (dx: number, dy: number) =>
    setShown((old) => {
      const box = svg.current?.getBoundingClientRect();
      if (!box) return old;
      const unit = CARD.width / old.zoom / box.width;
      return within({ ...old, x: old.x - dx * unit, y: old.y - dy * unit });
    });

  // By hand, as React's wheel events can't keep the page from scrolling.
  const zoomed = shown.zoom > 1;
  // biome-ignore lint/correctness/useExhaustiveDependencies: both only set state
  useEffect(() => {
    const pad = svg.current;
    if (!pad) return;
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey) {
        event.preventDefault();
        zoomBy(Math.exp(-event.deltaY * 0.01), event);
      } else if (zoomed) {
        event.preventDefault();
        moveBy(-event.deltaX, -event.deltaY);
      }
    };
    pad.addEventListener("wheel", wheel, { passive: false });
    return () => pad.removeEventListener("wheel", wheel);
  }, [zoomed]);

  const magnify = (event: PointerEvent) => {
    if (event.pointerType !== "touch") return;
    const { unit, ...at } = spotOf(event);
    loupe.current?.show(event, at, unit);
  };

  const hover = (event: PointerEvent) => {
    if (event.pointerType === "touch" || tool === "hand") return;
    const { unit, ...at } = spotOf(event);
    setAim((old) => {
      const dx = at.x - (old?.at.x ?? at.x);
      const dy = at.y - (old?.at.y ?? at.y);
      const length = Math.hypot(dx, dy);
      const way = length > 1 ? { x: dx / length, y: dy / length } : null;
      return tool === "pen"
        ? {
            at,
            pieces: new Set(pen.aim(at, way, reachOf(event, unit))),
            radius: 0,
          }
        : { at, pieces: new Set(), radius: REACH.eraser * unit };
    });
  };

  const commit = (before: Set<number>) => {
    history.current.push(before);
    if (history.current.length > 60) history.current.shift();
    onInk(new Set(ink.current));
    redraw();
  };

  const down = (event: PointerEvent) => {
    const wheelButton = event.pointerType === "mouse" && event.button === 1;
    if (event.pointerType === "mouse" && event.button && !wheelButton) return;
    try {
      svg.current?.setPointerCapture(event.pointerId);
    } catch {
      // Gone already – its moves come all the same.
    }
    if (event.pointerType === "touch") setTouched(true);
    setAim(null);
    fingers.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });
    if (fingers.current.size > 1) {
      // A second finger: this was never meant to be a stroke.
      if (stroke.current) ink.current = stroke.current.before;
      stroke.current = null;
      held.current = null;
      loupe.current?.hide();
      redraw();
      return;
    }
    if (tool === "hand" || wheelButton) {
      event.preventDefault();
      held.current = { x: event.clientX, y: event.clientY };
      return;
    }
    magnify(event);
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
    if (!fingers.current.has(event.pointerId)) {
      hover(event);
      return;
    }
    const finger = { x: event.clientX, y: event.clientY };
    if (fingers.current.size > 1) pinch(event.pointerId, finger);
    fingers.current.set(event.pointerId, finger);
    if (held.current) {
      moveBy(finger.x - held.current.x, finger.y - held.current.y);
      held.current = finger;
      return;
    }
    const now = stroke.current;
    if (!now) return;
    const events = event.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const each of events.length ? events : [event.nativeEvent]) {
      const { unit, ...to } = spotOf(each);
      // Too short a way has no direction yet.
      if (Math.hypot(to.x - now.at.x, to.y - now.at.y) < 4 * unit) continue;
      now.moved = true;
      if (tool === "pen") {
        const reach = reachOf(event, unit);
        now.on = pen.draw(ink.current, now.at, to, reach, now.on);
      } else pen.erase(ink.current, now.at, to, REACH.eraser * unit);
      now.at = to;
    }
    magnify(event);
    redraw();
  };

  const up = (event: PointerEvent) => {
    fingers.current.delete(event.pointerId);
    held.current = null;
    loupe.current?.hide();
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
      if (tool === "pen") {
        for (const piece of pen.aim(now.at, null, reachOf(event, unit))) {
          ink.current.add(piece);
        }
      } else {
        const next = { x: now.at.x + 0.1, y: now.at.y };
        pen.erase(ink.current, now.at, next, REACH.eraser * unit);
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

  const turnTo = (next: number) => {
    setAim(null);
    onAngle(next);
  };

  return (
    <>
      <Paper className="lg:col-start-2 lg:row-start-2">
        <svg
          aria-label={t.padLabel}
          className={cn(
            "h-full w-full touch-none select-none [-webkit-touch-callout:none]",
            CUT,
            tool === "pen" && "cursor-crosshair",
            tool === "eraser" && "cursor-cell",
            tool === "hand" && "cursor-grab active:cursor-grabbing"
          )}
          onPointerCancel={up}
          onPointerDown={down}
          onPointerLeave={() => setAim(null)}
          onPointerMove={move}
          onPointerUp={up}
          ref={svg}
          role="img"
          viewBox={`${shown.x} ${shown.y} ${CARD.width / shown.zoom} ${CARD.height / shown.zoom}`}
        >
          <g id={artId}>
            <CardArt
              angle={seen}
              card={card}
              color={color}
              ink={ink.current}
              level={level}
            />
          </g>
          {aim && aim.pieces.size > 0 && (
            <path
              className="pointer-events-none"
              d={inkPath(card, level, aim.pieces)}
              fill="none"
              opacity={0.4}
              stroke={color}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={11}
              transform={turnBy(seen)}
            />
          )}
          {aim && aim.radius > 0 && (
            <circle
              className="pointer-events-none fill-ink/5 stroke-ink"
              cx={aim.at.x}
              cy={aim.at.y}
              r={aim.radius}
              strokeWidth={1.5}
              vectorEffect="non-scaling-stroke"
            />
          )}
        </svg>
      </Paper>
      {touched && <Loupe ref={loupe} source={artId} />}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 lg:col-start-1 lg:row-start-2 lg:flex-col lg:flex-nowrap lg:items-stretch lg:gap-y-5">
        <div className="flex flex-wrap gap-2 sm:gap-2.5 lg:flex-col">
          <button
            aria-pressed={tool === "pen"}
            className={PILL}
            onClick={() => setTool("pen")}
            type="button"
          >
            <Pencil className={ICON} />
            {t.pen}
          </button>
          <button
            aria-pressed={tool === "eraser"}
            className={PILL}
            onClick={() => setTool("eraser")}
            type="button"
          >
            <Eraser className={ICON} />
            {t.eraser}
          </button>
          <button
            className={cn(PILL, OFF)}
            disabled={!history.current.length}
            onClick={undo}
            title={t.undo}
            type="button"
          >
            <Undo className={ICON} />
            <span className={NAME}>{t.undo}</span>
          </button>
          <button
            className={cn(PILL, OFF)}
            disabled={!ink.current.size}
            onClick={clear}
            title={t.clear}
            type="button"
          >
            <Trash className={ICON} />
            <span className={NAME}>{t.clear}</span>
          </button>
        </div>
        <div className={DIAL}>
          <button
            aria-label={t.turnLeft}
            className={ROUND_BUTTON}
            onClick={() => turnTo(angle - TURN)}
            title={t.turnLeft}
            type="button"
          >
            <TurnLeft className={ICON} />
          </button>
          <button
            aria-label={`${t.upright} (${angleOf(angle)}°)`}
            className={AMOUNT}
            disabled={!angleOf(angle)}
            onClick={() => turnTo(Math.round(angle / 360) * 360)}
            title={t.upright}
            type="button"
          >
            {angleOf(angle)}°
          </button>
          <button
            aria-label={t.turnRight}
            className={ROUND_BUTTON}
            onClick={() => turnTo(angle + TURN)}
            title={t.turnRight}
            type="button"
          >
            <TurnRight className={ICON} />
          </button>
        </div>
        <div className={DIAL}>
          <button
            aria-label={t.zoomOut}
            className={cn(ROUND_BUTTON, OFF)}
            disabled={!zoomed}
            onClick={() => zoomBy(1 / ZOOM_STEP)}
            title={t.zoomOut}
            type="button"
          >
            <ZoomOut className={ICON} />
          </button>
          <button
            aria-label={t.wholeCard}
            className={AMOUNT}
            disabled={!zoomed}
            onClick={() => setShown(WHOLE)}
            title={t.wholeCard}
            type="button"
          >
            {Math.round(shown.zoom * 100)} %
          </button>
          <button
            aria-label={t.zoomIn}
            className={cn(ROUND_BUTTON, OFF)}
            disabled={shown.zoom >= MAX_ZOOM}
            onClick={() => zoomBy(ZOOM_STEP)}
            title={t.zoomIn}
            type="button"
          >
            <ZoomIn className={ICON} />
          </button>
        </div>
        {zoomed && (
          <button
            aria-pressed={tool === "hand"}
            className={cn(PILL, "animate-pop-in max-lg:px-2.5")}
            onClick={() => setTool(tool === "hand" ? "pen" : "hand")}
            title={t.move}
            type="button"
          >
            <Move className={ICON} />
            <span className={NAME}>{t.move}</span>
          </button>
        )}
        {children}
      </div>
    </>
  );
};
