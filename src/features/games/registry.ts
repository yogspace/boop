import { createKo } from "@/features/ko/server/game";
import type { Game } from "@/features/rooms/server/game";
import { suggestWord, wordsFor } from "@/features/words/source";
import type { GameSlug } from "./list";

/**
 * Every game's rules, by slug – all a new game needs beside its page: write
 * a `Game` (features/rooms/server/game.ts) and name it here and in list.ts.
 */
export const RULES: Record<GameSlug, Game> = {
  ko: createKo({ words: wordsFor, suggest: suggestWord }) as Game,
};
