"use client";

import { m } from "motion/react";
import type { CSSProperties } from "react";
import { Check } from "@/components/doodles";
import { SPRING } from "@/components/motion";
import { markerOf } from "@/features/rooms/colors";
import { Avatar } from "@/features/rooms/ui/avatar";
import { dictionaryOf } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import type { ScreenProps } from "./screen";

/** Whose turn it is to strike, big, and who comes after. */
export const TurnBanner = ({ locale, view }: ScreenProps) => {
  const t = dictionaryOf(locale).ko;
  const { players, table, turn, playing } = view.state;
  const at = table.filter((entry) => entry.struck).length;
  const now = players.find((player) => player.id === turn?.id);
  if (!turn || !now) return null;
  const mine = turn.id === view.you;
  const may = mine || (turn.open && playing);
  return (
    <section
      aria-live="polite"
      className={cn(
        "scribble flex flex-wrap items-center gap-x-6 gap-y-4 rounded-[28px] px-5 py-4 sm:px-6",
        "scribble-tone",
        may ? "scribble-bold" : "scribble-thin"
      )}
      style={{ "--tone": markerOf(now.color) } as CSSProperties}
    >
      <m.span
        animate={{ opacity: 1, x: 0 }}
        className="flex min-w-0 flex-1 basis-64 items-center gap-4"
        initial={{ opacity: 0, x: 40 }}
        key={turn.id}
        transition={SPRING.bouncy}
      >
        <Avatar
          avatar={now.avatar}
          className="boil h-16 w-16 shrink-0"
          color={now.color}
        />
        <span>
          <span className="block font-black text-2xl tracking-tight sm:text-3xl">
            {mine ? t.youAreOn : t.theirTurn(now.name)}
          </span>
          <span className="block text-pretty text-muted">
            {mine ? t.yourTurn : turn.open ? t.openTurn(now.name) : t.waitTurn}
          </span>
        </span>
      </m.span>
      <ol aria-label={t.order} className="flex flex-wrap items-center gap-1.5">
        {players.map((player, i) => (
          <li
            className={cn(
              "relative flex h-12 w-12 items-center justify-center rounded-full",
              i === at && "scribble scribble-sm",
              i < at && "opacity-40"
            )}
            key={player.id}
            title={player.name}
          >
            <Avatar
              avatar={player.avatar}
              className="h-8 w-8"
              color={player.color}
            />
            {i < at && (
              <Check className="-right-0.5 -bottom-0.5 absolute h-5 w-5" />
            )}
            <span className="sr-only">{player.name}</span>
          </li>
        ))}
      </ol>
    </section>
  );
};
