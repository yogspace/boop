"use client";

import { type PointerEvent, useMemo, useRef, useState } from "react";
import { markerOf } from "@/features/rooms/colors";
import { LiveField } from "@/features/rooms/ui/pointers";
import { cn } from "@/lib/cn";
import { CARD, type Level } from "../card";
import { inkPath, penFor, type Spot } from "../ink";
import { reachOf } from "./pad";
import { usePaint } from "./paint";
import type { ScreenProps } from "./screen";
import { CardArt, CUT, useCard } from "./sheet";

/** Half as high as wide, on every screen: a strip out of a card. */
const STRIP = {
  height: CARD.width / 2,
  top: (CARD.height - CARD.width / 2) / 2,
};
const LEVEL: Level = 2;

/** The team's own card, the same for everyone in it. */
const seedOf = (code: string) =>
  [...code].reduce((sum, letter) => sum * 31 + letter.charCodeAt(0), 7) %
  100_000;

/**
 * While waiting for the game: one card for everyone. They see each other move
 * and paint on its lines, over each other's colors, too.
 */
export const Playground = ({
  view,
  room,
}: Pick<ScreenProps, "view" | "room">) => {
  const card = useCard(seedOf(view.code));
  const pen = useMemo(() => card && penFor(card, LEVEL), [card]);
  const { color, layers, add } = usePaint({ view, room });
  /** The pen is down: where, and on which piece. */
  const stroke = useRef<{ at: Spot; on: number | null; moved: boolean }>(null);
  /** What a hovering mouse would paint. */
  const [aim, setAim] = useState<ReadonlySet<number>>(new Set());

  /** Where a pointer is on the card – null beside the strip. */
  const spotOf = (
    { clientX, clientY }: { clientX: number; clientY: number },
    svg: SVGSVGElement
  ) => {
    const box = svg.getBoundingClientRect();
    const unit = CARD.width / box.width;
    const y = (clientY - box.top) * unit;
    if (y < 0 || y > STRIP.height) return null;
    return { x: (clientX - box.left) * unit, y: STRIP.top + y, unit };
  };

  const down = (event: PointerEvent<SVGSVGElement>) => {
    if (event.pointerType === "mouse" && event.button) return;
    const at = spotOf(event, event.currentTarget);
    if (!at || stroke.current) return;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Gone already – its moves come all the same.
    }
    setAim(new Set());
    stroke.current = { at, on: null, moved: false };
  };

  const move = (event: PointerEvent<SVGSVGElement>) => {
    if (!pen) return;
    const now = stroke.current;
    if (!now) {
      const at = spotOf(event, event.currentTarget);
      if (at && event.pointerType !== "touch") {
        setAim(new Set(pen.aim(at, null, reachOf(event, at.unit))));
      }
      return;
    }
    const inked = new Set<number>();
    const events = event.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const each of events.length ? events : [event.nativeEvent]) {
      const to = spotOf(each, event.currentTarget);
      if (!to) {
        now.on = null;
        continue;
      }
      // Too short a way has no direction yet.
      const way = Math.hypot(to.x - now.at.x, to.y - now.at.y);
      if (way < 4 * to.unit) continue;
      now.moved = true;
      now.on = pen.draw(inked, now.at, to, reachOf(event, to.unit), now.on);
      now.at = to;
    }
    add(inked);
  };

  const up = (event: PointerEvent<SVGSVGElement>) => {
    const now = stroke.current;
    stroke.current = null;
    if (!now || now.moved || !pen || event.type === "pointercancel") return;
    const { unit } = spotOf(event, event.currentTarget) ?? { unit: 1 };
    add(pen.aim(now.at, null, reachOf(event, unit)));
  };

  return (
    <LiveField
      at="playground"
      className="scribble aspect-[2/1] w-full touch-none rounded-3xl"
    >
      <svg
        aria-hidden="true"
        className={cn("h-full w-full cursor-crosshair", CUT)}
        onPointerCancel={up}
        onPointerDown={down}
        onPointerLeave={() => setAim(new Set())}
        onPointerMove={move}
        onPointerUp={up}
        viewBox={`0 ${STRIP.top} ${CARD.width} ${STRIP.height}`}
      >
        {card && (
          <>
            <CardArt card={card} level={LEVEL} />
            <g
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={11}
            >
              {[...layers].map(([one, pieces]) => (
                <path
                  d={inkPath(card, LEVEL, pieces)}
                  key={one}
                  stroke={markerOf(one)}
                />
              ))}
              {aim.size > 0 && (
                <path
                  d={inkPath(card, LEVEL, aim)}
                  opacity={0.4}
                  stroke={markerOf(color)}
                />
              )}
            </g>
          </>
        )}
      </svg>
    </LiveField>
  );
};
