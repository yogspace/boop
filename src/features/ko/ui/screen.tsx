"use client";

import { AnimatePresence, m } from "motion/react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { POP } from "@/components/motion";
import { Notice } from "@/components/ui";
import type { RoomView } from "@/features/rooms/protocol";
import { errorText } from "@/features/rooms/ui/code-form";
import type { Room } from "@/features/rooms/ui/use-room";
import type { Locale } from "@/i18n/config";
import type { KoAction, KoView } from "../protocol";

/**
 * What one sets oneself shows at once, and stays while the server's answers
 * to the steps before still come in – a slider would jump back and forth.
 */
export const useOwn = (value: number) => {
  const [own, setOwn] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const set = (next: number) => {
    setOwn(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOwn(null), 1200);
  };
  return [own ?? value, set] as const;
};

/** What every screen of the game gets. */
export type ScreenProps = {
  locale: Locale;
  view: RoomView<KoView>;
  room: Room<KoView>;
};

/** A move takes this long before its buttons show it (ms). */
const SLOW_MS = 600;

/**
 * Making moves; what was refused shows for a moment. `busy` only on a slow
 * line – going pale and back with every quick move, the buttons would flicker.
 * The same move twice at once (a double click) is one.
 */
export const useMoves = (room: Room<KoView>, locale: Locale) => {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const running = useRef(new Set<string>());
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const move = async (action: KoAction) => {
    const same = JSON.stringify(action);
    if (running.current.has(same)) return "busy";
    running.current.add(same);
    const slow = setTimeout(() => setBusy(true), SLOW_MS);
    clearTimeout(timer.current);
    const trouble = await room.play(action);
    clearTimeout(slow);
    running.current.delete(same);
    setBusy(false);
    setError(trouble);
    if (trouble) timer.current = setTimeout(() => setError(null), 5000);
    return trouble;
  };

  const notice: ReactNode = (
    <AnimatePresence>
      {error && (
        <m.div {...POP} key={error}>
          <Notice tone="error">{errorText(locale, error)}</Notice>
        </m.div>
      )}
    </AnimatePresence>
  );
  return { move, busy, notice };
};

export const hostName = (view: RoomView<KoView>) =>
  view.members.find((member) => member.id === view.host)?.name ?? "";
