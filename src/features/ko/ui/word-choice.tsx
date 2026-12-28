"use client";

import { PILL } from "@/components/ui";
import { DIFFICULTIES } from "@/features/words/word";
import { dictionaryOf } from "@/i18n/dictionaries";
import { type ScreenProps, useMoves } from "./screen";

/** Normal words or hard ones: the host picks, the others see it. */
export const WordChoice = ({ locale, view, room }: ScreenProps) => {
  const t = dictionaryOf(locale).ko;
  const { move, notice } = useMoves(room, locale);
  const isHost = view.host === view.you;
  return (
    <fieldset aria-label={t.words}>
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2">
        <span aria-hidden="true" className="mr-auto pr-3 font-bold">
          {t.words}
        </span>
        {DIFFICULTIES.map((difficulty) => (
          <button
            aria-pressed={difficulty === view.state.difficulty}
            className={PILL}
            disabled={!isHost || view.state.phase !== "lobby"}
            key={difficulty}
            onClick={() => move({ type: "difficulty", difficulty })}
            type="button"
          >
            {t.difficulties[difficulty]}
          </button>
        ))}
      </div>
      {notice && <div className="mt-3">{notice}</div>}
    </fieldset>
  );
};
