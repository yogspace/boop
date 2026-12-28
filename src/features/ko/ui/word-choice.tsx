"use client";

import { PILL } from "@/components/ui";
import { DIFFICULTIES } from "@/features/words/word";
import { dictionaryOf } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { type ScreenProps, useMoves } from "./screen";

/** Normal words or hard ones, for the host to pick. */
export const WordChoice = ({ locale, view, room }: ScreenProps) => {
  const t = dictionaryOf(locale).ko;
  const { move, notice } = useMoves(room, locale);
  return (
    <fieldset
      aria-label={t.words}
      className="flex items-center gap-1.5 sm:gap-2"
    >
      <span aria-hidden="true" className="pr-1 font-bold text-sm max-sm:hidden">
        {t.words}
      </span>
      {DIFFICULTIES.map((difficulty) => (
        <button
          aria-pressed={difficulty === view.state.difficulty}
          className={cn(PILL, "max-sm:px-3")}
          key={difficulty}
          onClick={() => move({ type: "difficulty", difficulty })}
          type="button"
        >
          {t.difficulties[difficulty]}
        </button>
      ))}
      {notice}
    </fieldset>
  );
};
