"use client";

import {
  type PointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/cn";
import { markerOf } from "../colors";
import type { Point, RoomView } from "../protocol";
import { Avatar } from "./avatar";
import type { Room } from "./use-room";

/** At most this often one's own pointer is sent (ms). */
const PACE_MS = 70;
/** A finger's place stays this long after it is lifted. */
const LINGER_MS = 2500;
/** The whole frame, where the pointer is over nothing in particular. */
const FRAME = "all";

type Seen = { point: Point; x: number; y: number; fresh: boolean };

/**
 * Everybody's pointers, live, for what a team looks at together. Around the
 * game's `children`: whatever in there has a `data-point` (the same for
 * everyone) is something to point at. A pointer is sent as a place on such a
 * thing, not on the screen, so it is right on any screen, big or small.
 */
export const Cursors = <State,>({
  room,
  view,
  children,
  className,
}: {
  room: Room<State>;
  view: RoomView<State>;
  children: ReactNode;
  className?: string;
}) => {
  const frame = useRef<HTMLDivElement>(null);
  const seen = useRef(new Map<string, Seen>());
  const marks = useRef(new Map<string, HTMLDivElement>());
  const wake = useRef(() => {});
  /** Whose pointers there are. */
  const [ids, setIds] = useState<string[]>([]);
  const { point, onPoint } = room;

  // ── The others' ──────────────────────────────────────────────────────────
  useEffect(() => {
    let running = 0;
    const draw = () => {
      running = 0;
      const box = frame.current?.getBoundingClientRect();
      if (!box) return;
      let moving = false;
      for (const [id, one] of seen.current) {
        const mark = marks.current.get(id);
        const { at, x, y } = one.point;
        const thing =
          at === FRAME
            ? frame.current
            : frame.current?.querySelector(`[data-point="${CSS.escape(at)}"]`);
        if (!mark || !thing) continue;
        const on = thing.getBoundingClientRect();
        const to = {
          x: on.left - box.left + x * on.width,
          y: on.top - box.top + y * on.height,
        };
        // Glides from one place to the next instead of jumping.
        const step = one.fresh ? 1 : 0.28;
        one.fresh = false;
        one.x += (to.x - one.x) * step;
        one.y += (to.y - one.y) * step;
        if (Math.hypot(to.x - one.x, to.y - one.y) > 0.4) moving = true;
        mark.style.transform = `translate3d(${one.x.toFixed(1)}px, ${one.y.toFixed(1)}px, 0)`;
        mark.style.opacity = "1";
        // Near the right edge its name goes to the other side.
        mark.toggleAttribute("data-left", one.x > box.width - 160);
      }
      if (moving) running = requestAnimationFrame(draw);
    };
    wake.current = () => {
      running ||= requestAnimationFrame(draw);
    };
    const stop = onPoint((id, to) => {
      if (to) {
        const known = seen.current.get(id);
        if (known) known.point = to;
        else seen.current.set(id, { point: to, x: 0, y: 0, fresh: true });
      } else seen.current.delete(id);
      setIds((old) => {
        const now = [...seen.current.keys()];
        return now.join() === old.join() ? old : now;
      });
      wake.current();
    });
    const resized = new ResizeObserver(() => wake.current());
    if (frame.current) resized.observe(frame.current);
    return () => {
      stop();
      resized.disconnect();
      cancelAnimationFrame(running);
    };
  }, [onPoint]);

  // A new one is drawn once its mark is there.
  // biome-ignore lint/correctness/useExhaustiveDependencies: that is what for
  useEffect(() => wake.current(), [ids]);

  // ── One's own ────────────────────────────────────────────────────────────
  const next = useRef<(() => Point | null) | null>(null);
  const sending = useRef(false);
  const lifted = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(lifted.current), []);

  /** One after the other: on a slow line fewer, never a queue. */
  const send = async (where: () => Point | null) => {
    next.current = where;
    if (sending.current) return;
    sending.current = true;
    while (next.current) {
      const now = next.current();
      next.current = null;
      await Promise.all([
        point(now),
        new Promise((resolve) => setTimeout(resolve, PACE_MS)),
      ]);
    }
    sending.current = false;
  };

  const alone = view.members.filter((member) => member.online).length < 2;

  const moved = ({ clientX, clientY }: PointerEvent) => {
    if (alone) return;
    clearTimeout(lifted.current);
    send(() => {
      const thing =
        document
          .elementFromPoint(clientX, clientY)
          ?.closest<HTMLElement>("[data-point]") ?? frame.current;
      if (!thing || !frame.current?.contains(thing)) return null;
      const on = thing.getBoundingClientRect();
      return {
        at: thing.dataset.point ?? FRAME,
        x: (clientX - on.left) / on.width,
        y: (clientY - on.top) / on.height,
      };
    });
  };

  const gone = (event: PointerEvent) => {
    if (alone) return;
    clearTimeout(lifted.current);
    lifted.current = setTimeout(
      () => send(() => null),
      event.pointerType === "mouse" ? 0 : LINGER_MS
    );
  };

  return (
    <div
      className={cn("relative", className)}
      onPointerDown={moved}
      onPointerLeave={gone}
      onPointerMove={moved}
      ref={frame}
    >
      {children}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20"
      >
        {ids.map((id) => {
          const member = view.members.find((one) => one.id === id);
          if (!member?.online || id === view.you) return null;
          const color = markerOf(member.color);
          return (
            <div
              className="group absolute top-0 left-0 opacity-0 will-change-transform"
              key={id}
              ref={(mark) => {
                if (mark) marks.current.set(id, mark);
                else marks.current.delete(id);
              }}
            >
              <svg
                aria-hidden="true"
                className="-top-1 -left-1 absolute h-7 w-7"
                viewBox="0 0 24 24"
              >
                <path
                  d="M4.2 3.4C9.4 5.4 14.6 7.6 19.8 10.1C17.6 11.2 15.2 12 12.9 12.8C12 15.1 11.1 17.4 9.9 19.7C7.8 14.3 5.9 8.9 4.2 3.4Z"
                  fill={color}
                  stroke="var(--color-card)"
                  strokeLinejoin="round"
                  strokeWidth={1.8}
                />
              </svg>
              <span
                className="absolute top-4 left-4 flex items-center gap-1.5 whitespace-nowrap rounded-[20px_18px_21px_17px] py-1 pr-3 pl-1 font-bold text-card text-xs group-data-[left]:right-1 group-data-[left]:left-auto"
                style={{ background: color }}
              >
                <span className="rounded-full bg-card p-0.5">
                  <Avatar
                    avatar={member.avatar}
                    className="h-6 w-6"
                    color={member.color}
                  />
                </span>
                {member.name}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
