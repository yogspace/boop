"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { GameSlug } from "@/features/games/list";
import type { Locale } from "@/i18n/config";
import { CODE_PARAM, cleanCode, isCode } from "../code";
import { keepLooks, myLooks } from "../me";
import {
  isIn,
  type Line,
  type Looks,
  type Point,
  type RoomInfo,
  type RoomRequest,
  type RoomView,
  type Trouble,
} from "../protocol";

/** Asks the server; what it refuses comes back as `error`. */
const ask = async <T>(
  path: string,
  body?: unknown
): Promise<{ data: T } | { error: string }> => {
  try {
    const response = await fetch(`/next/rooms${path}`, {
      ...(body !== undefined && {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
      cache: "no-store",
    });
    const data = (await response.json()) as T & Partial<Trouble>;
    return response.ok ? { data } : { error: data.error ?? "failed" };
  } catch {
    return { error: "failed" };
  }
};

/** Which game a code belongs to – for the hub, before going there. */
export const lookUp = (code: string) => ask<RoomInfo>(`/${code}`);

/** Puts a code into the address – or takes it out – without loading anew. */
const setAddress = (code: string | null) => {
  const url = new URL(window.location.href);
  if (code) url.searchParams.set(CODE_PARAM, code);
  else url.searchParams.delete(CODE_PARAM);
  window.history.replaceState(null, "", url);
};

type PointListener = (id: string, point: Point | null) => void;
type PassListener = (data: unknown) => void;

/** So much of the chat a browser remembers. */
const CHAT_LINES = 200;

/** `before`: up to this line it was there already when one came. */
type Heard = { lines: Line[]; before: number };
const NOTHING: Heard = { lines: [], before: 0 };

export type Room<State> = {
  /** `none`: no code yet. `in`: with a seat – with a name, too, if `named`. */
  status: "none" | "loading" | "in" | "lost";
  /** False for who came with a link, until they said who they are. */
  named: boolean;
  code: string;
  view: RoomView<State> | null;
  /** Of a lost room: why (`rooms.errors`). */
  error: string | null;
  /** The connection stands. */
  live: boolean;
  create: (name: string) => Promise<string | null>;
  join: (code: string, name: string) => Promise<string | null>;
  /** Another name, face or color – kept on this device, too. */
  look: (looks: Partial<Looks>) => Promise<string | null>;
  leave: () => Promise<void>;
  remove: (id: string) => Promise<string | null>;
  /** Shows the others where one points, null: nowhere. */
  point: (point: Point | null) => Promise<void>;
  /** Hears where the others point, until what it returns is called. */
  onPoint: (listener: PointListener) => () => void;
  /** Hears what the game passes on without a new view (`Told`). */
  onPass: (listener: PassListener) => () => void;
  /** The team's chat, as far as this browser has heard it. */
  chat: Heard;
  say: (text: string) => Promise<string | null>;
  /** A move in the game – resolves to what went wrong, or null. */
  play: (action: unknown) => Promise<string | null>;
};

/**
 * This browser's place in a team, for the code in the address (?tc=…): the
 * room as the server shows it, pushed after every change.
 */
export const useRoom = <State>(game: GameSlug, locale: Locale): Room<State> => {
  const code = cleanCode(useSearchParams().get(CODE_PARAM));
  const [view, setView] = useState<RoomView<State> | null>(null);
  const [status, setStatus] = useState<Room<State>["status"]>(
    code ? "loading" : "none"
  );
  const [chat, setChat] = useState<(Heard & { code: string }) | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState(true);
  /** Counted up to look again – the connection was refused. */
  const [attempt, setAttempt] = useState(0);
  const inside = view?.code === code && status === "in";
  const named = Boolean(
    view?.members.some((member) => member.id === view.you && isIn(member))
  );
  const leaving = useRef(false);
  const pointers = useRef(new Set<PointListener>());
  const passes = useRef(new Set<PassListener>());

  const lose = useCallback((reason: string) => {
    setView(null);
    setError(reason);
    setStatus("lost");
  }, []);

  const enter = useCallback((entered: RoomView) => {
    leaving.current = false;
    setView(entered as RoomView<State>);
    setError(null);
    setLive(true);
    setStatus("in");
    setAddress(entered.code);
    // As they are now – a color someone else had is another one.
    const me = entered.members.find((member) => member.id === entered.you);
    if (me && isIn(me)) {
      keepLooks({ name: me.name, avatar: me.avatar, color: me.color });
    }
  }, []);

  // A code in the address: is there such a room, and am I in it? If not, I
  // get a seat and see it, and am asked for my name (Door in room-page.tsx).
  // biome-ignore lint/correctness/useExhaustiveDependencies: `attempt` asks again
  useEffect(() => {
    if (!code) {
      setView(null);
      setStatus("none");
      return;
    }
    if (inside && attempt === 0) return;
    if (!isCode(code)) {
      lose("gone");
      return;
    }
    let current = true;
    let timer: ReturnType<typeof setTimeout>;
    if (!inside) setStatus("loading");
    const arrive = async () => {
      const answer = await lookUp(code);
      if ("error" in answer) return answer;
      const { game: played, full, view: own } = answer.data;
      if (played !== game) {
        // The same team code, another game's page.
        window.location.replace(`/${locale}/${played}?${CODE_PARAM}=${code}`);
        return null;
      }
      if (own) return { data: own };
      if (inside && named) return { error: "out" };
      if (full) return { error: "full" };
      if (!current) return null;
      return ask<RoomView>(`/${code}`, {
        ...myLooks(),
        do: "knock",
        locale,
      } satisfies RoomRequest);
    };
    arrive().then((answer) => {
      if (!current || !answer) return;
      if ("data" in answer) {
        setAttempt(0);
        enter(answer.data);
      } else if (answer.error === "failed" || answer.error === "tooMany") {
        // No connection, or too many at once: keep trying.
        setLive(false);
        timer = setTimeout(() => setAttempt((n) => n + 1), 4000);
      } else lose(answer.error);
    });
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [code, game, attempt]);

  // In: listen. The browser reconnects by itself, unless it is refused.
  useEffect(() => {
    if (!inside || attempt) return;
    const source = new EventSource(`/next/rooms/${code}/live?locale=${locale}`);
    source.addEventListener("room", (event) => {
      setView(JSON.parse(event.data));
      setLive(true);
    });
    source.addEventListener("point", (event) => {
      const { id, point } = JSON.parse(event.data);
      for (const hear of pointers.current) hear(id, point);
    });
    source.addEventListener("pass", (event) => {
      const data = JSON.parse(event.data);
      for (const hear of passes.current) hear(data);
    });
    source.addEventListener("chat", (event) => {
      const said: Line[] = JSON.parse(event.data);
      setChat((old) => {
        if (old?.code !== code) {
          return { code, lines: said, before: said.at(-1)?.n ?? 0 };
        }
        // After a new connection some come again.
        const last = old.lines.at(-1)?.n ?? 0;
        const fresh = said.filter(({ n }) => n > last);
        return {
          ...old,
          lines: [...old.lines, ...fresh].slice(-CHAT_LINES),
        };
      });
    });
    source.addEventListener("gone", (event) => {
      source.close();
      if (!leaving.current) lose(JSON.parse(event.data).reason ?? "out");
    });
    source.onerror = () => {
      setLive(false);
      if (source.readyState === EventSource.CLOSED) setAttempt(1);
    };
    return () => source.close();
  }, [inside, code, locale, attempt, lose]);

  const send = useCallback(
    async (body: RoomRequest) => {
      const answer = await ask(`/${code}`, body);
      return "error" in answer ? answer.error : null;
    },
    [code]
  );

  return {
    status,
    named,
    code,
    view: view?.code === code ? view : null,
    error,
    live,
    create: useCallback(
      async (name) => {
        const answer = await ask<RoomView>("", {
          ...myLooks(),
          game,
          name,
          locale,
        });
        if ("error" in answer) return answer.error;
        enter(answer.data);
        return null;
      },
      [game, locale, enter]
    ),
    join: useCallback(
      async (to, name) => {
        const answer = await ask<RoomView>(`/${to}`, {
          ...myLooks(),
          do: "join",
          name,
          locale,
        } satisfies RoomRequest);
        if ("error" in answer) return answer.error;
        if (answer.data.game !== game) {
          window.location.assign(
            `/${locale}/${answer.data.game}?${CODE_PARAM}=${to}`
          );
          return null;
        }
        enter(answer.data);
        return null;
      },
      [game, locale, enter]
    ),
    look: useCallback(
      async (looks) => {
        const trouble = await send({ do: "look", ...looks });
        if (!trouble) keepLooks(looks);
        return trouble;
      },
      [send]
    ),
    leave: useCallback(async () => {
      leaving.current = true;
      await send({ do: "leave" });
      setAddress(null);
    }, [send]),
    remove: useCallback((id) => send({ do: "remove", id }), [send]),
    point: useCallback(
      async (point) => {
        await send({ do: "point", point });
      },
      [send]
    ),
    onPoint: useCallback((listener) => {
      pointers.current.add(listener);
      return () => pointers.current.delete(listener);
    }, []),
    onPass: useCallback((listener) => {
      passes.current.add(listener);
      return () => passes.current.delete(listener);
    }, []),
    chat: chat?.code === code ? chat : NOTHING,
    say: useCallback((text) => send({ do: "say", text }), [send]),
    play: useCallback((action) => send({ do: "play", action }), [send]),
  };
};
