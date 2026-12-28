import { LOCALES, type Locale } from "@/i18n/config";

/**
 * A word to draw – one thing, by its name in each language. A language may be
 * missing: then only teams that don't need it get the word. Client-safe.
 */
export type Word = Partial<Record<Locale, string>> & {
  /** How hard it is to draw. Without one: normal. */
  difficulty?: Difficulty;
};

export const DIFFICULTIES = ["normal", "hard"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const isDifficulty = (value: unknown): value is Difficulty =>
  DIFFICULTIES.includes(value as Difficulty);

export const difficultyOf = (word: Word): Difficulty =>
  word.difficulty ?? "normal";

/** In a language – or in whichever there is. */
export const wordIn = (word: Word, locale: Locale) =>
  word[locale] ?? LOCALES.map((other) => word[other]).find(Boolean) ?? "";

export const WORD_LENGTH = { min: 2, max: 24 } as const;

/** Letters, with spaces or hyphens between – null for anything else. */
export const cleanWord = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  const word = value.normalize("NFC").replace(/\s+/g, " ").trim();
  if (word.length < WORD_LENGTH.min || word.length > WORD_LENGTH.max) {
    return null;
  }
  return /^\p{L}+(?:[ -]\p{L}+)*$/u.test(word) ? word : null;
};

/** Whether a word is among some, by its name in any language. */
export const isKnown = (word: string, words: readonly Word[]) => {
  const key = wordKey(word);
  return words.some((known) =>
    LOCALES.some((locale) => wordKey(known[locale] ?? "") === key)
  );
};

/** The same word, however it is written: “Eis-Bär” is “eisbär”. */
export const wordKey = (word: string) =>
  word.normalize("NFC").toLowerCase().replace(/[ -]/g, "");
