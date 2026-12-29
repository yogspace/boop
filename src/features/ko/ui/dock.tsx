"use client";

import { AnimatePresence, m } from "motion/react";
import {
  Children,
  type CSSProperties,
  createContext,
  type ReactElement,
  type ReactNode,
  useContext,
  useMemo,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { Pause } from "@/components/doodles";
import { SPRING, SWELL } from "@/components/motion";
import { Button } from "@/components/ui";
import { markerOf } from "@/features/rooms/colors";
import { Avatar } from "@/features/rooms/ui/avatar";
import { Chat, useChat } from "@/features/rooms/ui/chat";
import { Hopping } from "@/features/rooms/ui/pointers";
import { dictionaryOf } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { GameSetup } from "./game-setup";
import { clock, useSeconds } from "./pace";
import { hostName, type ScreenProps, useMoves } from "./screen";

/** The last seconds count. */
const SOON = 10;

const Slots = createContext<{
  action: HTMLElement | null;
  note: HTMLElement | null;
}>({ action: null, note: null });

/** Puts what a page's main thing to do is, and what went wrong, in the dock. */
export const DockAction = ({
  children,
  notice,
}: {
  children?: ReactNode;
  notice?: ReactNode;
}) => {
  const { action, note } = useContext(Slots);
  return (
    <>
      {action &&
        createPortal(
          <AnimatePresence initial={false}>
            {Children.toArray(children).map((child) => (
              <m.div
                {...SWELL}
                className="flex justify-center whitespace-nowrap [&>*]:shrink-0"
                key={(child as ReactElement).key}
              >
                {child}
              </m.div>
            ))}
          </AnimatePresence>,
          action
        )}
      {note && notice && createPortal(notice, note)}
    </>
  );
};

/** The time left, if there is an end to it. */
export const Clock = ({ view }: Pick<ScreenProps, "view">) => {
  const seconds = useSeconds(view);
  if (seconds === null) return null;
  const ready = view.state.phase === "ready";
  const soon = seconds <= SOON;
  return (
    <span
      className={cn(
        "scribble scribble-sm flex animate-pop-in items-center justify-center rounded-full font-black tabular-nums transition-colors duration-300",
        ready ? "h-14 w-14 text-3xl" : "px-3.5 py-1 text-lg",
        ready ? "scribble-host" : soon ? "scribble-danger" : "scribble-thin"
      )}
      role="timer"
    >
      <span
        className={cn("inline-block", soon && "animate-boop")}
        key={soon ? seconds : "calm"}
      >
        {ready ? seconds : clock(seconds)}
      </span>
    </span>
  );
};

/** What the clock is about, in a few words. */
const aboutOf = ({ locale, view }: Pick<ScreenProps, "locale" | "view">) => {
  const t = dictionaryOf(locale).ko;
  const { phase, turn, paused, round, rounds, players } = view.state;
  const isHost = view.host === view.you;
  if (phase === "ready") {
    return <p className="font-black text-lg sm:text-xl">{t.readyTitle}</p>;
  }
  if (phase === "guess") {
    const now = players.find(({ id }) => id === turn?.id);
    if (!now) return null;
    return (
      <p className="flex items-center gap-2 font-black sm:text-lg">
        <Hopping by={now.id}>
          <Avatar
            avatar={now.avatar}
            className="boil h-9 w-9"
            color={now.color}
          />
        </Hopping>
        <span className="truncate max-sm:max-w-36">
          {now.id === view.you ? t.youAreOn : t.theirTurn(now.name)}
        </span>
      </p>
    );
  }
  if (phase === "draw") return null;
  if (phase === "end") {
    return isHost ? null : <p>{t.waitAgain(hostName(view))}</p>;
  }
  if (paused) {
    return (
      <p>
        <span className="font-black text-lg">{t.paused}</span>{" "}
        {!isHost && (
          <span className="text-muted">{t.waitNext(hostName(view))}</span>
        )}
      </p>
    );
  }
  if (phase !== "reveal" || round >= rounds) return null;
  return <p className="font-bold">{t.nextIn}</p>;
};

/** One goes out to the left as the next comes in from the right. */
const About = (props: Pick<ScreenProps, "locale" | "view">) => {
  const { host, you, state } = props.view;
  const { phase, turn, paused } = state;
  const about = aboutOf(props);
  return (
    <AnimatePresence initial={false} mode="popLayout">
      {about && (
        <m.div
          animate={{ opacity: 1, x: 0 }}
          aria-live="polite"
          className={cn(
            // On a phone there is only room for either this or the button.
            phase === "guess" &&
              "max-sm:group-has-[[data-action]:not(:empty)]:sr-only",
            phase === "reveal" && !paused && host === you && "max-sm:sr-only"
          )}
          exit={{ opacity: 0, x: -40, transition: { duration: 0.14 } }}
          initial={{ opacity: 0, x: 40 }}
          key={`${phase}-${turn?.id}-${paused}`}
          transition={SPRING.bouncy}
        >
          {about}
        </m.div>
      )}
    </AnimatePresence>
  );
};

/** The host's break. In the middle of a round it starts at its end. */
const Break = ({ locale, view, room }: ScreenProps) => {
  const t = dictionaryOf(locale).ko;
  const { phase, paused } = view.state;
  const { move, busy, notice } = useMoves(room, locale);
  const inRound = phase === "draw" || phase === "guess";
  if (view.host !== view.you || phase === "end") return null;
  if (phase === "ready") {
    return (
      <>
        <Button
          disabled={busy}
          onClick={() => move({ type: "stop" })}
          size="sm"
          variant="plain"
        >
          {t.stop}
        </Button>
        <DockAction notice={notice} />
      </>
    );
  }
  // There, “next round” is what ends the break.
  if (paused && phase === "reveal") return null;
  const label = !paused
    ? inRound
      ? t.pauseAfter
      : t.pause
    : inRound
      ? t.pauseNot
      : t.resume;
  const going = paused && !inRound;
  return (
    <>
      <Button
        aria-label={label}
        className={cn(!going && "max-sm:px-2.5")}
        disabled={busy}
        onClick={() => move({ type: "pause", on: !paused })}
        size="sm"
        title={label}
        variant={going ? "go" : paused ? "primary" : "plain"}
      >
        {!going && <Pause className="h-5 w-5" />}
        <span className={cn(!going && "max-sm:hidden")}>{label}</span>
      </Button>
      <DockAction notice={notice} />
    </>
  );
};

/** Slides in from below, and out again. */
const Bar = ({ children }: { children: ReactNode }) => (
  <m.div
    animate={{ y: 0, opacity: 1 }}
    className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col items-center gap-2 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    exit={{ y: 160, opacity: 0 }}
    initial={{ y: 160, opacity: 0 }}
    transition={SPRING.soft}
  >
    {children}
  </m.div>
);
const BOX =
  "scribble pointer-events-auto flex max-w-full items-center justify-center rounded-[30px] px-4 py-3 sm:px-5";

/**
 * Around the game: a bar that stays at the bottom of the window. In the lobby
 * it has what the host sets (GameSetup); then the clock, the host's break and
 * the page's main thing to do (`DockAction`). Above it, or beside it where
 * there is room, is the chat.
 */
export const Docked = ({
  children,
  ...props
}: ScreenProps & { children: ReactNode }) => {
  const [action, setAction] = useState<HTMLElement | null>(null);
  const [note, setNote] = useState<HTMLElement | null>(null);
  const slots = useMemo(() => ({ action, note }), [action, note]);
  const { phase, players, turn } = props.view.state;
  const lobby = phase === "lobby";
  const chat = <Chat {...props} {...useChat(props)} />;
  // While the words are struck out, the bar is in the color of whose turn it is.
  const now = players.find(({ id }) => id === turn?.id);
  return (
    <Slots value={slots}>
      {children}
      <AnimatePresence initial={false}>
        {lobby ? (
          <Bar key="lobby">
            {chat}
            <div
              className={cn(BOX, "scribble-host flex-col gap-2 max-sm:w-full")}
              data-dock=""
            >
              <GameSetup {...props} />
            </div>
          </Bar>
        ) : (
          <Bar key="game">
            {chat}
            <div className="pointer-events-auto empty:hidden" ref={setNote} />
            <div
              className={cn(
                BOX,
                "group flex-wrap gap-x-3 gap-y-2.5 sm:gap-x-4",
                now && "scribble-tone",
                now?.id === props.view.you && "scribble-bold"
              )}
              data-dock=""
              // A press on its buttons is one to see, too (Hopping) – not
              // while everyone draws for themselves.
              data-point={phase === "draw" ? undefined : "bar"}
              style={
                now && ({ "--tone": markerOf(now.color) } as CSSProperties)
              }
            >
              <About locale={props.locale} view={props.view} />
              {/* The vote's clock is with the words: nobody has to watch it. */}
              {phase !== "end" && <Clock view={props.view} />}
              <Break {...props} />
              <div className="contents" data-action="" ref={setAction} />
            </div>
          </Bar>
        )}
      </AnimatePresence>
    </Slots>
  );
};
