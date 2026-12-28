"use client";

import { useEffect, useId, useRef, useState } from "react";
import { dictionaryOf } from "@/i18n/dictionaries";
import { DRAW_TIME } from "../protocol";
import { clock } from "./pace";
import type { ScreenProps } from "./screen";

/** The others watch the slider move: soon, but not for every step. */
const SEND_MS = 100;

/** How long everyone has to draw, for the host to set. */
export const DrawTime = ({ locale, view, room }: ScreenProps) => {
  const t = dictionaryOf(locale).ko;
  const id = useId();
  const { drawTime } = view.state;
  const [now, setNow] = useState<number>(drawTime);
  useEffect(() => setNow(drawTime), [drawTime]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <div className="flex w-full flex-col">
      <label
        className="flex items-baseline justify-between gap-3 font-bold text-xs sm:text-sm"
        htmlFor={id}
      >
        {t.drawTime}
        <span className="whitespace-nowrap font-black text-base tabular-nums leading-tight">
          {t.minutes(clock(now))}
        </span>
      </label>
      <span className="relative flex h-7 items-center">
        <span
          aria-hidden="true"
          className="scribble-rule absolute inset-x-1 [--scribble-width:3px]"
        />
        <input
          aria-valuetext={t.seconds(now)}
          className="marker-range relative w-full"
          id={id}
          max={DRAW_TIME.max}
          min={DRAW_TIME.min}
          onChange={(event) => {
            const seconds = Number(event.target.value);
            setNow(seconds);
            clearTimeout(timer.current);
            timer.current = setTimeout(async () => {
              if (await room.play({ type: "time", seconds })) setNow(drawTime);
            }, SEND_MS);
          }}
          step={DRAW_TIME.step}
          type="range"
          value={now}
        />
      </span>
    </div>
  );
};
