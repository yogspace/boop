import type { Payload } from "payload";
import { LOCALES } from "@/i18n/config";
import { allWords } from "./collections";
import { DEFAULT_WORDS } from "./defaults";
import {
  DIFFICULTIES,
  type Difficulty,
  difficultyOf,
  type Word,
  wordKey,
} from "./word";

/** Every name of a word, to tell whether it is there: “de:schnecke”. */
const names = (word: Word) =>
  LOCALES.flatMap((locale) => {
    const name = word[locale];
    return name ? [`${locale}:${wordKey(name)}`] : [];
  });

/** Adds the code's words the list hasn't got; the rest stays. */
export const seedWords = async (
  payload: Payload,
  difficulties: readonly Difficulty[] = DIFFICULTIES
) => {
  const own = await allWords(payload);
  const known = new Set(own.flatMap(names));
  const missing = DEFAULT_WORDS.filter(
    (word) =>
      difficulties.includes(difficultyOf(word)) &&
      !names(word).some((name) => known.has(name))
  );
  // A few at a time – one by one takes long, all at once is too many.
  for (let i = 0; i < missing.length; i += 25) {
    await Promise.all(
      missing
        .slice(i, i + 25)
        .map((data) =>
          payload.create({ collection: "words", data, overrideAccess: true })
        )
    );
  }
  return `${missing.length} added, ${own.length} kept`;
};

/**
 * At the start: a difficulty without any words gets the code's. So does one
 * that is new, in a list that has been there for long.
 */
export const seedFirstWords = async (payload: Payload) => {
  const counts = await Promise.all(
    DIFFICULTIES.map((difficulty) =>
      payload.count({
        collection: "words",
        // Without one, a word is normal.
        where: {
          difficulty:
            difficulty === "normal"
              ? { not_equals: "hard" }
              : { equals: difficulty },
        },
        overrideAccess: true,
      })
    )
  );
  const none = DIFFICULTIES.filter((_, i) => !counts[i].totalDocs);
  if (none.length) {
    payload.logger.info(`[words] ${await seedWords(payload, none)}`);
  }
};
