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
import type { Member, Point, RoomView } from "../protocol";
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
  const listeners = new Set<() => void>();
  return {
    points,
    set: (id: string, point: Point | null) => {
      if (point) points.set(id, point);
      else points.delete(id);
      for (const listener of listeners) listener();
    },
    hear: (listener: () => void) => {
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

  const next = useRef<(() => Point | null) | null>(null);
  const sending = useRef(false);
  const sent = useRef("null");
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

  const alone = view.members.filter((member) => member.online).length < 2;

  const thingAt = (x: number, y: number) => {
    const thing = document
      .elementFromPoint(x, y)
      ?.closest<HTMLElement>("[data-point]");
    return thing && frame.current?.contains(thing) ? thing : null;
  };

  const moved = ({ clientX, clientY }: PointerEvent) => {
    if (alone) return;
    clearTimeout(lifted.current);
    send(() => {
      const thing = thingAt(clientX, clientY);
      if (!thing) return null;
      const at = thing.dataset.point as string;
      if (!("live" in thing.dataset)) return { at, x: 0.5, y: 0.5 };
      const on = thing.getBoundingClientRect();
      return {
        at,
        x: (clientX - on.left) / on.width,
        y: (clientY - on.top) / on.height,
      };
    });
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
        onPointerDown={moved}
        onPointerLeave={gone}
        onPointerMove={moved}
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
    "--scribble-paint": `conic-gradient(from 315deg, ${parts(colors)})`,
    ...(fill && {
      "--scribble-fill": `linear-gradient(100deg, ${parts(washes)})`,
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
                <Avatar
                  avatar={member.avatar}
                  className={leads ? "h-7.5 w-7.5" : "h-4 w-4"}
                  color={member.color}
                />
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
 * leave a line behind that soon runs dry, one's own, too.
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
        for (let i = 1; i < spots.length; i++) {
          if (spots[i].start) continue;
          // Runs dry instead of fading: see-through pieces would show their joints.
          const left = 1 - (now - spots[i].time) / TRAIL_MS;
          pen.lineWidth = Math.max(4, width / 100) * scale * left;
          pen.beginPath();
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
        if (trails && (far > 0.4 || !last)) {
          const line = lines.current.get(id) ?? [];
          line.push({ ...now, time: performance.now(), start: !last });
          lines.current.set(id, line);
        }
        mark.style.transform = `translate3d(${(now.x * width).toFixed(1)}px, ${(now.y * height).toFixed(1)}px, 0)`;
        mark.style.opacity = "1";
        // Near an edge its name goes to the other side.
        const { offsetWidth, offsetHeight } =
          mark.lastElementChild as HTMLElement;
        mark.toggleAttribute(
          "data-left",
          now.x * width + offsetWidth + 32 > width
        );
        mark.toggleAttribute(
          "data-up",
          now.y * height + offsetHeight + 32 > height
        );
      }
      if (trails && drawLines(width, height)) moving = true;
      if (moving) running = requestAnimationFrame(draw);
    };
    wake.current = () => {
      running ||= requestAnimationFrame(draw);
    };
    const stop = store.hear(() => wake.current());
    const resized = new ResizeObserver(() => wake.current());
    if (box.current) resized.observe(box.current);
    return () => {
      stop();
      resized.disconnect();
      cancelAnimationFrame(running);
    };
  }, [at, store, trails]);

  // A new one is drawn once its mark is there.
  const ids = who.map(({ id }) => id).join();
  // biome-ignore lint/correctness/useExhaustiveDependencies: that is what for
  useEffect(() => wake.current(), [ids]);

  const own = (start: boolean) => (event: PointerEvent<HTMLDivElement>) => {
    const on = event.currentTarget.getBoundingClientRect();
    const line = lines.current.get(you) ?? [];
    line.push({
      x: (event.clientX - on.left) / on.width,
      y: (event.clientY - on.top) / on.height,
      time: performance.now(),
      start,
    });
    lines.current.set(you, line);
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
              className="group absolute top-0 left-0 opacity-0 will-change-transform"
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
              <span
                className={cn(
                  "absolute flex items-center whitespace-nowrap font-bold text-card group-data-[left]:right-1 group-data-[up]:top-auto group-data-[up]:bottom-1 group-data-[left]:left-auto",
                  leads
                    ? "top-5 left-5 gap-2 rounded-[10px_27px_31px_26px] py-1.5 pr-4 pl-1.5 text-lg group-data-[left]:rounded-[30px_10px_31px_26px]"
                    : "top-2.5 left-2.5 gap-1.5 rounded-[6px_18px_21px_17px] py-1 pr-3 pl-1 text-xs group-data-[left]:rounded-[20px_6px_21px_17px]"
                )}
                style={{ background: color }}
              >
                <span className="rounded-full bg-card p-0.5">
                  <Avatar
                    avatar={member.avatar}
                    className={leads ? "h-10 w-10" : "h-6 w-6"}
                    color={member.color}
                  />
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
