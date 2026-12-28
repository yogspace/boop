"use client";

import { Leave } from "@/components/doodles";
import { Button } from "@/components/ui";
import type { Locale } from "@/i18n/config";
import { dictionaryOf } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import type { Room } from "./use-room";

/** Out of the team, after a question. */
export const LeaveButton = <State,>({
  locale,
  room,
  className,
  small,
}: {
  locale: Locale;
  room: Room<State>;
  className?: string;
  /** On a phone only the sign. */
  small?: boolean;
}) => {
  const t = dictionaryOf(locale).rooms;
  return (
    <Button
      className={cn("text-danger-deep max-sm:px-2", className)}
      onClick={() => {
        if (window.confirm(t.leaveSure)) room.leave();
      }}
      size="sm"
      variant="ghost"
    >
      <Leave className="h-5 w-5" />
      <span className={cn(small && "max-sm:sr-only")}>{t.leave}</span>
    </Button>
  );
};
