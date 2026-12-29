"use client";

import { AnimatePresence, m } from "motion/react";
import {
  type FormEvent,
  type MouseEvent,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { ArrowRight, Down, Speech } from "@/components/doodles";
import { POP, SPRING } from "@/components/motion";
import { FIELD_BOX, FIELD_INPUT, Notice, ROUND_BUTTON } from "@/components/ui";
import type { Locale } from "@/i18n/config";
import { dictionaryOf } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { markerOf } from "../colors";
import { isIn, LINE_LENGTH, type Line, type RoomView } from "../protocol";
import { Avatar } from "./avatar";
import { errorText } from "./code-form";
import type { Room } from "./use-room";

/** How long a new line shows beside the folded chat: longer ones longer (ms). */
const freshFor = (text: string) => Math.min(9000, 3500 + 60 * text.length);

const wash = (color: number) =>
  `color-mix(in srgb, ${markerOf(color)} 16%, white)`;

/** A click that leaves the focus, and with it a phone's keyboard, where it is. */
const keepFocus = (event: MouseEvent) => event.preventDefault();

type Props<State> = {
  locale: Locale;
  room: Room<State>;
  view: RoomView<State>;
};

/**
 * What of the chat is open, read and half written – kept outside of `Chat`,
 * which moves along when the bar it stands on is another one.
 */
export const useChat = <State,>({
  room,
  view,
}: Pick<Props<State>, "room" | "view">) => {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [seen, setSeen] = useState(0);
  const [fresh, setFresh] = useState<Line | null>(null);
  /** It was just opened by hand: one wants to write. */
  const writes = useRef(false);
  const { lines, before } = room.chat;
  const { chats, you } = view;
  const last = lines.at(-1);

  useEffect(() => {
    if (open && chats) setSeen(last?.n ?? 0);
    if (open || !last || last.n <= before || last.id === you) {
      setFresh(null);
      return;
    }
    setFresh(last);
    const timer = setTimeout(() => setFresh(null), freshFor(last.text));
    return () => clearTimeout(timer);
  }, [open, chats, last, before, you]);

  // On a phone it lies over the game: folded again when that goes on.
  useEffect(() => {
    if (!chats && !window.matchMedia("(min-width: 64rem)").matches) {
      setOpen(false);
    }
  }, [chats]);

  const read = Math.max(seen, before);
  return {
    open,
    setOpen,
    draft,
    setDraft,
    fresh,
    writes,
    unread: lines.filter(({ n, id }) => n > read && id !== you).length,
  };
};

/** What was written, the newest at the bottom. */
const Lines = <State,>({ locale, room, view }: Props<State>) => {
  const t = dictionaryOf(locale).rooms;
  const { lines } = room.chat;
  const box = useRef<HTMLDivElement>(null);
  /** Not scrolled up to read: new lines move it on. */
  const atEnd = useRef(true);
  const last = lines.at(-1);

  useLayoutEffect(() => {
    if (!box.current || !last) return;
    if (atEnd.current || last.id === view.you) {
      box.current.scrollTop = box.current.scrollHeight;
    }
  }, [last, view.you]);

  return (
    <div
      className="flex max-h-[36dvh] flex-col gap-1 overflow-y-auto overscroll-contain px-1 empty:hidden lg:max-h-72"
      onScroll={({
        currentTarget: { scrollTop, scrollHeight, clientHeight },
      }) => {
        atEnd.current = scrollHeight - clientHeight - scrollTop < 40;
      }}
      ref={box}
      role="log"
    >
      {lines.map((line, i) => {
        const own = line.id === view.you;
        const first = lines[i - 1]?.id !== line.id;
        // As they look now, if they are still here.
        const { name, avatar, color } =
          view.members.find(({ id }) => id === line.id) ?? line;
        return (
          <m.div
            animate={{ opacity: 1, y: 0 }}
            className={cn(
              "flex max-w-[88%] gap-1.5",
              own ? "self-end" : "self-start",
              first && i > 0 && "mt-1.5"
            )}
            initial={{ opacity: 0, y: 10 }}
            key={line.n}
            transition={SPRING.soft}
          >
            {!own && (
              <span className="w-7 shrink-0">
                {first && (
                  <Avatar avatar={avatar} className="h-7 w-7" color={color} />
                )}
              </span>
            )}
            <p className="flex min-w-0 flex-col items-start">
              <span
                className={cn(
                  "font-bold text-xs leading-5",
                  (own || !first) && "sr-only"
                )}
              >
                {own ? t.you : name}
              </span>
              <span
                className={cn(
                  "select-text px-3 py-1.5 font-medium text-sm transition-colors duration-300 [overflow-wrap:anywhere]",
                  own
                    ? "rounded-[17px_18px_6px_16px]"
                    : "rounded-[6px_18px_17px_16px]"
                )}
                style={{ background: wash(color) }}
              >
                {line.text}
              </span>
            </p>
          </m.div>
        );
      })}
    </div>
  );
};

/** Where one writes. */
const Write = <State,>({
  locale,
  room,
  draft,
  setDraft,
  writes,
}: Props<State> & {
  draft: string;
  setDraft: (draft: string) => void;
  writes: RefObject<boolean>;
}) => {
  const t = dictionaryOf(locale).rooms;
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (writes.current) input.current?.focus();
    writes.current = false;
  }, [writes]);

  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (!draft.trim()) return;
    setDraft("");
    const trouble = await room.say(draft);
    setError(trouble);
    // Not lost – unless there is something new already.
    if (trouble && !input.current?.value) setDraft(draft);
  };

  return (
    <>
      {error && <Notice tone="error">{errorText(locale, error)}</Notice>}
      <form className="flex items-center gap-2.5" onSubmit={send}>
        <span className={cn(FIELD_BOX, "min-w-0 flex-1 rounded-full")}>
          <input
            aria-label={t.chatPlaceholder}
            autoComplete="off"
            className={cn(FIELD_INPUT, "py-2")}
            enterKeyHint="send"
            maxLength={LINE_LENGTH}
            onChange={(event) => {
              setError(null);
              setDraft(event.target.value);
            }}
            placeholder={t.chatPlaceholder}
            ref={input}
            value={draft}
          />
        </span>
        <button
          aria-label={t.chatSend}
          className={cn(ROUND_BUTTON, "scribble-ink")}
          onMouseDown={keepFocus}
          type="submit"
        >
          <ArrowRight className="h-5 w-5" />
        </button>
      </form>
    </>
  );
};

/**
 * The team's chat, while the game lets them. In a place of its own above the
 * bar at the bottom (put it into that), in the corner where there is room.
 * Folded away it is a button that counts what is new and shows it for a
 * moment.
 */
export const Chat = <State,>({
  open,
  setOpen,
  fresh,
  unread,
  draft,
  setDraft,
  writes,
  ...props
}: Props<State> & ReturnType<typeof useChat>) => {
  const { locale, room, view } = props;
  const t = dictionaryOf(locale).rooms;
  const opener = useRef<HTMLButtonElement>(null);
  /** Folded by hand: the keyboard goes on at the button. */
  const folded = useRef(false);
  const company = view.members.some(
    (member) => member.id !== view.you && isIn(member)
  );
  const shown = view.chats && (company || room.chat.lines.length > 0);

  const unfold = () => {
    writes.current = true;
    setOpen(true);
  };
  const fold = () => {
    folded.current = true;
    setOpen(false);
  };
  useEffect(() => {
    if (!open && folded.current) opener.current?.focus();
    folded.current = false;
  }, [open]);

  return (
    <div className="flex w-full flex-col items-end empty:hidden lg:absolute lg:right-5 lg:bottom-[max(0.75rem,env(safe-area-inset-bottom))] lg:w-80">
      <AnimatePresence initial={false} mode="popLayout">
        {shown && open && (
          <m.section
            {...POP}
            aria-label={t.chat}
            // In the corner it stands higher than the bar beside it.
            className="scribble pointer-events-auto flex w-full max-w-md flex-col gap-2.5 rounded-[28px] p-3.5 lg:mb-21"
            key="open"
            onKeyDown={(event) => {
              if (event.key === "Escape") fold();
            }}
            style={{ originX: 1, originY: 1 }}
          >
            <div className="flex items-center justify-between pl-1.5">
              <h2 className="text-lg">{t.chat}</h2>
              <button
                aria-expanded
                aria-label={t.chatClose}
                className={ROUND_BUTTON}
                onClick={fold}
                type="button"
              >
                <Down className="h-5 w-5" />
              </button>
            </div>
            <Lines {...props} />
            <Write
              {...props}
              draft={draft}
              setDraft={setDraft}
              writes={writes}
            />
          </m.section>
        )}
        {shown && !open && (
          <m.div
            {...POP}
            className="flex w-full flex-col items-end gap-2"
            key="folded"
            style={{ originX: 1, originY: 1 }}
          >
            <div className="flex w-full justify-end" role="status">
              <AnimatePresence mode="popLayout">
                {fresh && (
                  <m.button
                    {...POP}
                    className="scribble scribble-sm scribble-thin pointer-events-auto flex max-w-[min(20rem,85%)] items-start gap-2 rounded-[18px] py-1.5 pr-3.5 pl-2 text-left lg:max-w-full"
                    key={fresh.n}
                    onClick={unfold}
                    style={{ originX: 1, originY: 1 }}
                    type="button"
                  >
                    <Avatar
                      avatar={fresh.avatar}
                      className="h-7 w-7 shrink-0 animate-hop"
                      color={fresh.color}
                    />
                    <span className="min-w-0">
                      <span className="block font-bold text-xs">
                        {fresh.name}
                      </span>
                      <span className="line-clamp-2 font-medium text-sm [overflow-wrap:anywhere]">
                        {fresh.text}
                      </span>
                    </span>
                  </m.button>
                )}
              </AnimatePresence>
            </div>
            <button
              aria-expanded={false}
              aria-label={unread ? `${t.chat}, ${t.chatNew(unread)}` : t.chat}
              className={cn(ROUND_BUTTON, "pointer-events-auto h-12 w-12")}
              onClick={unfold}
              ref={opener}
              title={t.chat}
              type="button"
            >
              <Speech className="h-6.5 w-6.5" />
              {unread > 0 && (
                <span
                  className="absolute -top-1.5 -right-1.5 flex h-6 min-w-6 animate-boop items-center justify-center rounded-full bg-ink px-1.5 font-black text-card text-xs tabular-nums"
                  key={unread}
                >
                  {unread}
                </span>
              )}
            </button>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
};
