"use client";

import { AnimatePresence, m } from "motion/react";
import {
  type CSSProperties,
  createContext,
  type PointerEvent,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Pencil } from "@/components/doodles";
import { SPRING } from "@/components/motion";
import { cn } from "@/lib/cn";
import { markerOf } from "../colors";
import { isIn, type Member, type Point, type RoomView } from "../protocol";
import { Avatar } from "./avatar";
import type { Room } from "./use-room";

/**
 * Where the others are, live. No two screens are laid out alike, so a pointer
 * only shows where it means the same to everybody:
 *
 * - in a `LiveField`, a box in the same proportions everywhere: as a cursor;
 * - at any other thing with a `data-point` (the same for everyone), by
 *   `usePointed` and `Lookers`: as the faces of who is there.
 *
 * Both only inside of `Pointers`, which sends one's own.
 */

/** At most this often one's own pointer is sent (ms). */
const PACE_MS = 70;
/** A finger's place stays this long after it is lifted: in a field, on a thing. */
const LINGER_MS = { field: 2500, thing: 8000 };
/** What a cursor draws behind it is gone after this. */
const TRAIL_MS = 1400;

const createStore = () => {
  const points = new Map<string, Point>();
  const listeners = new Set<(id: string, point: Point | null) => void>();
  /** How often someone has pressed a thing, by member. */
  const presses = new Map<string, number>();
  const count = (id: string) => presses.set(id, (presses.get(id) ?? 0) + 1);
  return {
    points,
    presses,
    press: (id: string) => {
      count(id);
      for (const listener of listeners) listener(id, null);
    },
    set: (id: string, point: Point | null) => {
      const before = points.get(id);
      if (point?.down && !(before?.down && before.at === point.at)) {
        count(id);
      }
      if (point) points.set(id, point);
      else points.delete(id);
      for (const listener of listeners) listener(id, point);
    },
    hear: (listener: (id: string, point: Point | null) => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    /** Who is at a thing – as text, so the same people are the same. */
    at: (at: string) =>
      [...points].flatMap(([id, point]) => (point.at === at ? id : [])).join(),
  };
};

const Team = createContext<{
  store: ReturnType<typeof createStore>;
  members: Member[];
  you: string;
  /** Who everybody should watch: whose turn it is. */
  lead?: string;
}>({ store: createStore(), members: [], you: "" });

/** Around a page whose things can be pointed at. */
export const Pointers = <State,>({
  room,
  view,
  lead,
  children,
}: {
  room: Room<State>;
  view: RoomView<State>;
  /** Whose pointer is a good deal bigger than the others'. */
  lead?: string;
  children: ReactNode;
}) => {
  const frame = useRef<HTMLDivElement>(null);
  const [store] = useState(createStore);
  const { point, onPoint } = room;
  useEffect(() => onPoint(store.set), [onPoint, store]);

  const queue = useRef<{ where: () => Point | null; keep: boolean }[]>([]);
  const sending = useRef(false);
  const sent = useRef("null");
  const lifted = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(lifted.current), []);

  /**
   * One after the other: on a slow line fewer, the last one counts. Only one
   * to `keep` (the pen comes down or up) is never left out, or a click of
   * several would be lost.
   */
  const send = async (where: () => Point | null, keep = false) => {
    if (!queue.current.at(-1)?.keep) queue.current.pop();
    queue.current.push({ where, keep });
    if (sending.current) return;
    sending.current = true;
    for (;;) {
      const next = queue.current.shift();
      if (!next) break;
      const now = next.where();
      // On a thing it doesn't matter where: said once.
      const same = JSON.stringify(now);
      if (same === sent.current) continue;
      sent.current = same;
      await Promise.all([
        point(now),
        new Promise((resolve) => setTimeout(resolve, PACE_MS)),
      ]);
    }
    sending.current = false;
  };

  const { members, you } = view;
  const alone =
    members.filter((member) => member.online).length < 2 ||
    !members.some((member) => member.id === you && isIn(member));

  const thingAt = (x: number, y: number) => {
    const thing = document
      .elementFromPoint(x, y)
      ?.closest<HTMLElement>("[data-point]");
    return thing && frame.current?.contains(thing) ? thing : null;
  };

  const moved = ({ clientX, clientY, buttons, type }: PointerEvent) => {
    if (alone) return;
    clearTimeout(lifted.current);
    send(() => {
      const thing = thingAt(clientX, clientY);
      if (!thing) return null;
      const at = thing.dataset.point as string;
      const pressed = buttons & 1 && { down: true as const };
      if (!("live" in thing.dataset)) return { at, x: 0.5, y: 0.5, ...pressed };
      const on = thing.getBoundingClientRect();
      return {
        at,
        x: (clientX - on.left) / on.width,
        y: (clientY - on.top) / on.height,
        ...pressed,
      };
    }, type !== "pointermove");
  };

  const gone = ({ pointerType, clientX, clientY }: PointerEvent) => {
    if (alone) return;
    clearTimeout(lifted.current);
    const thing = pointerType === "mouse" ? null : thingAt(clientX, clientY);
    const linger = "live" in (thing?.dataset ?? {}) ? "field" : "thing";
    lifted.current = setTimeout(
      () => send(() => null),
      pointerType === "mouse" ? 0 : LINGER_MS[linger]
    );
  };

  return (
    <Team value={{ store, members: view.members, you: view.you, lead }}>
      <div
        onPointerDown={(event) => {
          moved(event);
          if (thingAt(event.clientX, event.clientY)) store.press(view.you);
        }}
        onPointerLeave={gone}
        onPointerMove={moved}
        onPointerUp={moved}
        ref={frame}
      >
        {children}
      </div>
    </Team>
  );
};

/** The others who are at a thing right now, the lead first. */
export const usePointed = (at: string): Member[] => {
  const { store, members, you, lead } = useContext(Team);
  const ids = useSyncExternalStore(
    store.hear,
    () => store.at(at),
    () => ""
  ).split(",");
  return members
    .filter(({ id, online }) => online && id !== you && ids.includes(id))
    .sort((a, b) => Number(b.id === lead) - Number(a.id === lead));
};

/** Someone's face, that hops whenever they press a thing (`by`: their id). */
export const Hopping = ({
  by,
  className,
  children,
}: {
  by: string;
  className?: string;
  children: ReactNode;
}) => {
  const { store } = useContext(Team);
  const times = useSyncExternalStore(
    store.hear,
    () => store.presses.get(by) ?? 0,
    () => 0
  );
  // Not for what was pressed before it was there.
  const [before] = useState(times);
  return (
    <span
      className={cn("block", times !== before && "animate-hop", className)}
      key={times}
    >
      {children}
    </span>
  );
};

/** Equal parts of a circle or a line, one per color, with hard edges. */
const parts = (colors: string[]) =>
  colors
    .map((color, i) => {
      const [from, to] = [i, i + 1].map((n) =>
        ((n * 100) / colors.length).toFixed(1)
      );
      return `${color} ${from}% ${to}%`;
    })
    .join(", ");

/**
 * Colors a thing by who is at it: its frame has a piece in everybody's color,
 * with `fill` it is highlighted in them, too.
 */
export const pointedStyle = (who: Member[], fill = false) => {
  if (!who.length) return undefined;
  const colors = who.map(({ color }) => markerOf(color));
  const washes = colors.map(
    (color) => `color-mix(in srgb, ${color} 20%, white)`
  );
  return {
    "--color-ink": colors[0],
    ...(fill && { "--scribble-fill": washes[0] }),
    ...(who.length > 1 && {
      "--scribble-paint": `conic-gradient(from 315deg, ${parts(colors)})`,
      ...(fill && {
        "--scribble-wash": `linear-gradient(100deg, ${parts(washes)})`,
      }),
    }),
  } as CSSProperties;
};

/**
 * The faces of who is at a thing, the lead's bigger. They stand on its upper
 * edge and reach 34px above it: that much room keeps other words readable.
 */
export const Lookers = ({ who }: { who: Member[] }) => {
  const { lead } = useContext(Team);
  return (
    <span
      aria-hidden="true"
      className="-translate-x-1/2 -mb-1.5 pointer-events-none absolute bottom-full left-1/2 z-10 flex flex-row-reverse items-end"
    >
      <AnimatePresence>
        {who.map((member) => {
          const leads = member.id === lead;
          return (
            <m.span
              animate={{ opacity: 1, scale: 1 }}
              className={cn(
                "-mr-1.5 rounded-full first:mr-0",
                leads ? "z-10 p-[3px]" : "p-0.5"
              )}
              exit={{ opacity: 0, scale: 0.3 }}
              initial={{ opacity: 0, scale: 0.3 }}
              key={member.id}
              layout
              style={{ background: markerOf(member.color) }}
              title={member.name}
              transition={SPRING.bouncy}
            >
              <span className="block rounded-full bg-card p-0.5">
                <Hopping by={member.id}>
                  <Avatar
                    avatar={member.avatar}
                    className={leads ? "h-7.5 w-7.5" : "h-4 w-4"}
                    color={member.color}
                  />
                </Hopping>
              </span>
            </m.span>
          );
        })}
      </AnimatePresence>
    </span>
  );
};

type Spot = { x: number; y: number; time: number; start: boolean };

/**
 * A box everyone has in the same proportions – whoever puts it on a page sees
 * to that. Pointers in it show live, with name and face; with `trails` they
 * draw while they are pressed, a line that soon runs dry, one's own, too.
 */
export const LiveField = ({
  at,
  children,
  className,
  style,
  trails,
}: {
  at: string;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  trails?: boolean;
}) => {
  const { store, members, you, lead } = useContext(Team);
  const who = usePointed(at);
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const marks = useRef(new Map<string, HTMLDivElement>());
  /** Where the cursors are shown: on their way to where they point. */
  const shown = useRef(new Map<string, { x: number; y: number }>());
  const lines = useRef(new Map<string, Spot[]>());
  /** Who of the others is drawing. */
  const pressed = useRef(new Set<string>());
  const addSpot = useRef((id: string, x: number, y: number, start: boolean) => {
    const line = lines.current.get(id) ?? [];
    line.push({ x, y, time: performance.now(), start });
    lines.current.set(id, line);
  }).current;
  const colors = useRef(new Map<string, string>());
  colors.current = new Map(
    members.map(({ id, color }) => [id, markerOf(color)])
  );
  const wake = useRef(() => {});

  useEffect(() => {
    let running = 0;

    const drawLines = (width: number, height: number) => {
      const pen = canvas.current?.getContext("2d");
      if (!pen || !canvas.current) return false;
      const scale = window.devicePixelRatio || 1;
      const [w, h] = [width * scale, height * scale].map(Math.round);
      if (canvas.current.width !== w || canvas.current.height !== h) {
        canvas.current.width = w;
        canvas.current.height = h;
      }
      pen.clearRect(0, 0, w, h);
      pen.lineCap = "round";
      const now = performance.now();
      for (const [id, spots] of lines.current) {
        while (spots.length && now - spots[0].time > TRAIL_MS) spots.shift();
        if (!spots.length) lines.current.delete(id);
        pen.strokeStyle = colors.current.get(id) ?? markerOf(0);
        pen.fillStyle = pen.strokeStyle;
        for (let i = 0; i < spots.length; i++) {
          // Runs dry instead of fading: see-through pieces would show their joints.
          const left = 1 - (now - spots[i].time) / TRAIL_MS;
          pen.lineWidth = Math.max(4, width / 100) * scale * left;
          pen.beginPath();
          if (spots[i].start) {
            // Where the pen came down: a dot, all there is of a click.
            const { x, y } = spots[i];
            pen.arc(x * w, y * h, pen.lineWidth * 0.75, 0, Math.PI * 2);
            pen.fill();
          }
          if (spots[i].start || !i) continue;
          pen.moveTo(spots[i - 1].x * w, spots[i - 1].y * h);
          pen.lineTo(spots[i].x * w, spots[i].y * h);
          pen.stroke();
        }
      }
      return lines.current.size > 0;
    };

    const draw = () => {
      running = 0;
      if (!box.current) return;
      const { clientWidth: width, clientHeight: height } = box.current;
      let moving = false;
      for (const [id, mark] of marks.current) {
        const to = store.points.get(id);
        if (to?.at !== at) continue;
        const last = shown.current.get(id);
        // Glides from one place to the next instead of jumping.
        const now = last
          ? {
              x: last.x + (to.x - last.x) * 0.28,
              y: last.y + (to.y - last.y) * 0.28,
            }
          : { x: to.x, y: to.y };
        const far = Math.hypot((to.x - now.x) * width, (to.y - now.y) * height);
        if (far > 0.4) moving = true;
        shown.current.set(id, now);
        if (far > 0.4 && pressed.current.has(id)) {
          addSpot(id, now.x, now.y, false);
        }
        mark.style.transform = `translate3d(${(now.x * width).toFixed(1)}px, ${(now.y * height).toFixed(1)}px, 0)`;
        mark.style.opacity = "1";
      }
      if (trails && drawLines(width, height)) moving = true;
      if (moving) running = requestAnimationFrame(draw);
    };
    wake.current = () => {
      running ||= requestAnimationFrame(draw);
    };
    const stop = store.hear((id, point) => {
      const here = trails && point?.at === at ? point : null;
      const was = pressed.current.has(id);
      if (here && Boolean(here.down) !== was) {
        // The line begins and ends where the pen did, not on the glide there.
        addSpot(id, here.x, here.y, !was);
        shown.current.set(id, { x: here.x, y: here.y });
      }
      if (here?.down) pressed.current.add(id);
      else pressed.current.delete(id);
      wake.current();
    });
    const resized = new ResizeObserver(() => wake.current());
    if (box.current) resized.observe(box.current);
    return () => {
      stop();
      resized.disconnect();
      cancelAnimationFrame(running);
    };
  }, [at, store, trails, addSpot]);

  // A new one is drawn once its mark is there.
  const ids = who.map(({ id }) => id).join();
  // biome-ignore lint/correctness/useExhaustiveDependencies: that is what for
  useEffect(() => wake.current(), [ids]);

  const own = (start: boolean) => (event: PointerEvent<HTMLDivElement>) => {
    // Only pressed it draws.
    if (!(event.buttons & 1)) return;
    const on = event.currentTarget.getBoundingClientRect();
    addSpot(
      you,
      (event.clientX - on.left) / on.width,
      (event.clientY - on.top) / on.height,
      start
    );
    wake.current();
  };

  return (
    <div
      className={cn("relative", className)}
      data-live=""
      data-point={at}
      onPointerDown={trails ? own(true) : undefined}
      onPointerEnter={trails ? own(true) : undefined}
      onPointerMove={trails ? own(false) : undefined}
      ref={box}
      style={style}
    >
      {children}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20"
      >
        {trails && (
          <canvas
            className="absolute inset-0 h-full w-full"
            height={0}
            ref={canvas}
            width={0}
          />
        )}
        {who.map((member) => {
          const color = markerOf(member.color);
          const leads = member.id === lead;
          return (
            <div
              className="absolute top-0 left-0 opacity-0 will-change-transform"
              key={member.id}
              ref={(mark) => {
                if (mark) marks.current.set(member.id, mark);
                else {
                  marks.current.delete(member.id);
                  shown.current.delete(member.id);
                }
              }}
            >
              <svg
                aria-hidden="true"
                className={cn(
                  "absolute",
                  leads ? "-top-2 -left-2 h-14 w-14" : "-top-1 -left-1 h-7 w-7"
                )}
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
              {/* Always on this side of the arrow, also past the field's edge. */}
              <span
                className={cn(
                  "absolute flex w-max items-center whitespace-nowrap font-bold text-card",
                  leads
                    ? "top-5 left-5 gap-2 rounded-[10px_27px_31px_26px] py-1.5 pr-4 pl-1.5 text-lg"
                    : "top-2.5 left-2.5 gap-1.5 rounded-[6px_18px_21px_17px] py-1 pr-3 pl-1 text-xs"
                )}
                style={{ background: color }}
              >
                <span className="rounded-full bg-card p-0.5">
                  <Hopping by={member.id}>
                    <Avatar
                      avatar={member.avatar}
                      className={leads ? "h-10 w-10" : "h-6 w-6"}
                      color={member.color}
                    />
                  </Hopping>
                </span>
                {member.name}
                {/* Theirs is the pen right now. */}
                {leads && <Pencil className="boil h-6 w-6" />}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
