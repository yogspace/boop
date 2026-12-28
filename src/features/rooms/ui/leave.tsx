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
}: {
  locale: Locale;
  room: Room<State>;
  className?: string;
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
      {t.leave}
    </Button>
  );
};
