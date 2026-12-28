"use client";

import { useEffect, useId, useState } from "react";
import type { Locale } from "@/i18n/config";
import { dictionaryOf } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { LEVELS, type Level } from "../card";

/** How many lines the card shows: easy (many) to hard (few). */
export const LevelSlider = ({
  locale,
  level,
  onLevel,
  disabled,
}: {
  locale: Locale;
  level: Level;
  onLevel: (level: Level) => void;
  disabled?: boolean;
}) => {
  const t = dictionaryOf(locale).ko;
  const id = useId();
  // At once under the finger – the server's answer comes after.
  const [now, setNow] = useState(level);
  useEffect(() => setNow(level), [level]);
  const hint = t.levelHints[now - 1];
  return (
    <div className="flex w-full max-w-72 flex-col gap-1">
      <label className="flex justify-between font-bold text-sm" htmlFor={id}>
        {t.density}
        {hint && <span className="font-medium text-muted">{hint}</span>}
      </label>
      <span className="relative flex h-8 items-center">
        <span
          aria-hidden="true"
          className="scribble-rule absolute inset-x-1 [--scribble-width:3px]"
        />
        <input
          aria-valuetext={t.levels[now - 1]}
          className="marker-range relative w-full"
          disabled={disabled}
          id={id}
          max={LEVELS.length}
          min={1}
          onChange={(event) => {
            const next = Number(event.target.value) as Level;
            setNow(next);
            onLevel(next);
          }}
          step={1}
          type="range"
          value={now}
        />
      </span>
      <span aria-hidden="true" className="flex justify-between text-sm">
        {t.levels.map((name, i) => (
          <span
            className={cn(i + 1 === now ? "font-black" : "text-muted")}
            key={name}
          >
            {name}
          </span>
        ))}
      </span>
    </div>
  );
};
