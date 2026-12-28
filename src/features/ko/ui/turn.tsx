import { m } from "motion/react";
import type { CSSProperties } from "react";
import { Check } from "@/components/doodles";
import { SPRING } from "@/components/motion";
import { markerOf } from "@/features/rooms/colors";
import { Avatar } from "@/features/rooms/ui/avatar";
import { Hopping } from "@/features/rooms/ui/pointers";
import { dictionaryOf } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import type { ScreenProps } from "./screen";

/**
 * Who strikes after whom, small: who has already, and a ring around whose
 * turn it is. In words the bar at the bottom says it (Docked).
 */
export const Order = ({ locale, view }: ScreenProps) => {
  const t = dictionaryOf(locale).ko;
  const { players, table, turn } = view.state;
  if (!turn) return null;
  const at = table.filter((entry) => entry.struck).length;
  return (
    <ol aria-label={t.order} className="flex flex-wrap items-center gap-1">
      {players.map((player, i) => (
        <li
          aria-current={i === at ? "step" : undefined}
          className={cn(
            "relative flex h-11 w-11 items-center justify-center rounded-full",
            "transition-opacity duration-300",
            i < at && "opacity-40"
          )}
          key={player.id}
          title={player.name}
        >
          {i === at && (
            <m.span
              aria-hidden="true"
              className="scribble scribble-sm absolute! inset-0 rounded-full"
              layoutId="turn"
              style={{ "--color-ink": markerOf(player.color) } as CSSProperties}
              transition={SPRING.bouncy}
            />
          )}
          <Hopping by={player.id} className="relative">
            <Avatar avatar={player.avatar} color={player.color} />
          </Hopping>
          {i < at && (
            <Check className="absolute right-0 bottom-0 h-4.5 w-4.5" />
          )}
          <span className="sr-only">{player.name}</span>
        </li>
      ))}
    </ol>
  );
};
