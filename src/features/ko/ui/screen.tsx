"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { Notice } from "@/components/ui";
import type { RoomView } from "@/features/rooms/protocol";
import { errorText } from "@/features/rooms/ui/code-form";
import type { Room } from "@/features/rooms/ui/use-room";
import type { Locale } from "@/i18n/config";
import type { KoAction, KoView } from "../protocol";

/** What every screen of the game gets. */
export type ScreenProps = {
  locale: Locale;
  view: RoomView<KoView>;
  room: Room<KoView>;
};

/** Making moves; what was refused shows for a moment. */
export const useMoves = (room: Room<KoView>, locale: Locale) => {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const move = async (action: KoAction) => {
    setBusy(true);
    clearTimeout(timer.current);
    const trouble = await room.play(action);
    setBusy(false);
    setError(trouble);
    if (trouble) timer.current = setTimeout(() => setError(null), 5000);
    return trouble;
  };

  const notice: ReactNode = error && (
    <Notice tone="error">{errorText(locale, error)}</Notice>
  );
  return { move, busy, notice };
};

export const hostName = (view: RoomView<KoView>) =>
  view.members.find((member) => member.id === view.host)?.name ?? "";
