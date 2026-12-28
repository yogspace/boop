import type { Outcome } from "@/features/ko/protocol";
import type { Locale } from "@/i18n/config";
import { keepWords, keptWords } from "./cache";
import { DEFAULT_WORDS } from "./defaults";
import { DIFFICULTIES, difficultyOf, isKnown, type Word } from "./word";

/**
 * The one bridge between the games and the CMS: words come out, a winning
 * word goes in. Loaded only when needed, and the game goes on without it.
 */
const connect = async () => {
  const [{ default: config }, { getPayload }, collections] = await Promise.all([
    import("@payload-config"),
    import("payload"),
    import("./collections"),
  ]);
  return { payload: await getPayload({ config }), ...collections };
};

/** Fewer than this of a difficulty can't fill a game: the code's it is. */
const ENOUGH = 60;

export const wordsFor = async (): Promise<Word[]> => {
  const kept = keptWords();
  if (kept) return kept;
  try {
    const { payload, allWords } = await connect();
    const words = (await allWords(payload)).map(({ id: _, ...word }) => word);
    return keepWords(
      DIFFICULTIES.flatMap((difficulty) => {
        const these = (word: Word) => difficultyOf(word) === difficulty;
        const own = words.filter(these);
        return own.length >= ENOUGH ? own : DEFAULT_WORDS.filter(these);
      })
    );
  } catch (error) {
    console.error("[words] the code's words it is:", error);
    return keepWords(DEFAULT_WORDS);
  }
};

/** So many wait for a decision at most – beyond, someone is flooding. */
const MOST_OPEN = 300;

export const suggestWord = async ({
  word,
  locale,
  votes,
}: {
  word: string;
  /** The language it was typed in – the others are the admin's to add. */
  locale: Locale;
  votes: number;
}): Promise<Outcome> => {
  try {
    const { payload, allWords, suggestionKey } = await connect();
    // Nothing to decide about: the admin doesn't get to see it.
    if (isKnown(word, await allWords(payload))) return "known";
    const key = suggestionKey(locale, word);
    const [before, open] = await Promise.all([
      payload.find({
        collection: "word-suggestions",
        where: { key: { equals: key } },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      }),
      payload.count({
        collection: "word-suggestions",
        where: { status: { equals: "open" } },
        overrideAccess: true,
      }),
    ]);
    const [same] = before.docs;
    if (same) {
      await payload.update({
        collection: "word-suggestions",
        id: same.id,
        data: { votes: same.votes + votes },
        overrideAccess: true,
      });
      return "before";
    }
    if (open.totalDocs >= MOST_OPEN) return "failed";
    await payload.create({
      collection: "word-suggestions",
      data: { word, locale, key, votes, status: "open" },
      overrideAccess: true,
    });
    return "sent";
  } catch (error) {
    console.error("[words] could not hand in the suggestion:", error);
    return "failed";
  }
};
