import type { Word } from "./word";

/**
 * The words, kept for a minute – a round shouldn't wait for the database. On
 * `globalThis`: the admin's routes and the game's may have this module each
 * on their own.
 */
const shared = globalThis as {
  boopWords?: { words: Word[]; until: number } | null;
};

const KEEP_MS = 60_000;

export const keptWords = () => {
  const kept = shared.boopWords;
  return kept && kept.until > Date.now() ? kept.words : null;
};

export const keepWords = (words: Word[]) => {
  shared.boopWords = { words, until: Date.now() + KEEP_MS };
  return words;
};

export const forgetWords = () => {
  shared.boopWords = null;
};
