"use client";

import { AnimatePresence, m } from "motion/react";
import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { Cross, People, Star } from "@/components/doodles";
import { SPRING } from "@/components/motion";
import { Button } from "@/components/ui";
import type { Locale } from "@/i18n/config";
import { dictionaryOf } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { CODE_PARAM } from "../code";
import { markerOf } from "../colors";
import { isIn, type RoomView } from "../protocol";
import { Avatar } from "./avatar";
import { LeaveButton } from "./leave";
import type { Room } from "./use-room";

type BarProps<State> = {
  locale: Locale;
  room: Room<State>;
  view: RoomView<State>;
  /** The game's name, for the invitation. */
  title: string;
};

/** True for a moment after something was copied. */
const useCopied = () => {
  const [copied, setCopied] = useState(false);
  const copy = async (text: string, ask: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt(ask, text);
    }
  };
  return { copied, copy };
};

/** The team's code; a click copies it. */
const CodeBadge = ({ locale, code }: { locale: Locale; code: string }) => {
  const t = dictionaryOf(locale).rooms;
  const { copied, copy } = useCopied();
  return (
    <button
      aria-label={`${t.copyCode}: ${code}`}
      className="scribble scribble-ink flex flex-col items-center rounded-2xl px-4 py-1.5 transition-transform hover:-rotate-1 hover:scale-105 active:scale-95"
      onClick={() => copy(code, t.code)}
      title={t.copyCode}
      type="button"
    >
      <span aria-live="polite" className="font-bold text-xs opacity-75">
        {copied ? t.codeCopied : t.code}
      </span>
      <span className="font-black text-xl leading-6 tracking-[0.18em]">
        {code}
      </span>
    </button>
  );
};

/** Hands out a link into the team. */
const Invite = <State,>({ locale, view, title }: BarProps<State>) => {
  const t = dictionaryOf(locale).rooms;
  const { copied, copy } = useCopied();
  const share = async () => {
    // Without the language: everyone gets their own.
    const url = `${window.location.origin}/${view.game}?${CODE_PARAM}=${view.code}`;
    // The system's sheet where people have it at hand – on phones.
    if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      const text = t.shareText(title, view.code);
      await navigator.share({ title, text, url }).catch(() => undefined);
      return;
    }
    await copy(url, t.share);
  };
  return (
    <Button onClick={share} size="sm" variant="plain">
      {copied ? t.copied : t.share}
    </Button>
  );
};

/** Who is in the team; the host can send someone out. */
const Members = <State,>({
  locale,
  room,
  view,
  className,
}: BarProps<State> & { className?: string }) => {
  const t = dictionaryOf(locale).rooms;
  const isHost = view.host === view.you;
  return (
    <ul className={cn("flex flex-wrap items-center gap-2", className)}>
      <AnimatePresence initial={false}>
        {view.members.map((member) => (
          <m.li
            animate={{ opacity: member.online ? 1 : 0.45, scale: 1 }}
            // In their color, with a dashed line until they are in.
            className={cn(
              "scribble scribble-sm scribble-thin flex items-center gap-1.5 rounded-full py-1 pr-3 pl-1.5 font-bold text-sm",
              !isIn(member) && "scribble-dashed scribble-clear"
            )}
            exit={{ opacity: 0, scale: 0.4 }}
            initial={{ opacity: 0, scale: 0.4 }}
            key={member.id}
            layout
            style={
              {
                "--color-ink": markerOf(member.color),
                ...(isIn(member) && {
                  "--scribble-fill": `color-mix(in srgb, ${markerOf(member.color)} 13%, white)`,
                }),
              } as CSSProperties
            }
            title={member.online ? undefined : t.away}
            transition={SPRING.bouncy}
          >
            {/* Another face pops in. */}
            <span className="animate-boop" key={member.avatar}>
              <Avatar
                avatar={member.avatar}
                className={cn(!isIn(member) && "boil")}
                color={member.color}
              />
            </span>
            {isIn(member) ? (
              <span className="animate-boop">{member.name}</span>
            ) : (
              <span className="font-medium text-muted">{t.notReady}</span>
            )}
            {member.id === view.you && (
              <span className="font-medium text-muted">({t.you})</span>
            )}
            {!member.online && <span className="sr-only">({t.away})</span>}
            {member.id === view.host && (
              <span title={t.host}>
                <Star className="h-4 w-4" />
                <span className="sr-only">({t.host})</span>
              </span>
            )}
            {isHost && member.id !== view.you && (
              <button
                aria-label={t.remove(member.name || t.guest)}
                className="-my-1 -mr-2 flex h-8 w-8 items-center justify-center rounded-full text-danger transition-transform hover:scale-125 active:scale-90"
                onClick={() => {
                  if (window.confirm(t.removeSure(member.name || t.guest))) {
                    room.remove(member.id);
                  }
                }}
                type="button"
              >
                <Cross className="h-4 w-4" />
              </button>
            )}
          </m.li>
        ))}
      </AnimatePresence>
    </ul>
  );
};

/** Before the game: the team's code, inviting, who is in, leaving. */
export const TeamBar = <State,>(props: BarProps<State>) => {
  const { locale, room, view } = props;
  const t = dictionaryOf(locale).rooms;
  return (
    <section
      aria-label={t.doorTitle(view.code)}
      className="mb-6 flex animate-fade flex-wrap items-center gap-x-5 gap-y-3 sm:mb-8 sm:gap-y-4"
    >
      <span className="flex items-center gap-2.5 sm:gap-3">
        <CodeBadge code={view.code} locale={locale} />
        <Invite {...props} />
      </span>
      <Members
        {...props}
        className="flex-1 max-md:order-last max-md:basis-full"
      />
      <LeaveButton className="ml-auto" locale={locale} room={room} />
    </section>
  );
};

/**
 * During the game only a line, for the game to have the room: how far it is
 * (`children`), leaving, and behind an icon the code – for the host the whole
 * team, too, to invite someone or send them out.
 */
export const GameBar = <State,>({
  children,
  ...props
}: BarProps<State> & { children?: ReactNode }) => {
  const { locale, room, view } = props;
  const t = dictionaryOf(locale).rooms;
  const [open, setOpen] = useState(false);
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);

  // Closes like a menu: with Escape, or a click anywhere else.
  useEffect(() => {
    if (!open) return;
    const pressed = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    const typed = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      opener.current?.focus();
    };
    window.addEventListener("pointerdown", pressed);
    window.addEventListener("keydown", typed);
    return () => {
      window.removeEventListener("pointerdown", pressed);
      window.removeEventListener("keydown", typed);
    };
  }, [open]);

  return (
    <section
      aria-label={t.doorTitle(view.code)}
      // Above the game, for what the icon opens to lie over it.
      className="relative z-30 mb-3 flex min-h-10 animate-fade items-center justify-between gap-4"
    >
      <div className="min-w-0">{children}</div>
      <div className="relative flex shrink-0 items-center gap-1" ref={box}>
        <button
          aria-controls={id}
          aria-expanded={open}
          aria-label={t.team}
          className="flex h-10 w-10 items-center justify-center rounded-full transition-transform hover:-rotate-6 hover:scale-110 active:scale-90 aria-expanded:scale-110"
          onClick={() => setOpen(!open)}
          ref={opener}
          title={t.team}
          type="button"
        >
          <People className="h-6.5 w-6.5" />
        </button>
        <LeaveButton locale={locale} room={room} small />
        <AnimatePresence>
          {open && (
            <m.div
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              className="scribble absolute top-full right-0 z-40 mt-2 flex w-max max-w-[min(22rem,calc(100vw-2rem))] origin-top-right flex-col gap-4 rounded-3xl p-4"
              exit={{ opacity: 0, scale: 0.7, transition: { duration: 0.12 } }}
              id={id}
              initial={{ opacity: 0, scale: 0.7, rotate: 4 }}
              transition={SPRING.bouncy}
            >
              <span className="flex items-center gap-3">
                <CodeBadge code={view.code} locale={locale} />
                {view.host === view.you && <Invite {...props} />}
              </span>
              {view.host === view.you && <Members {...props} />}
            </m.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
};
