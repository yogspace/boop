import type {
  CollectionConfig,
  Endpoint,
  Field,
  PayloadRequest,
} from "payload";
import { adminOnly, isAdmin, nobody } from "@/access";
import { LOCALE_NAMES, LOCALES, type Locale } from "@/i18n/config";
import { forgetWords } from "./cache";
import {
  cleanWord,
  DIFFICULTIES,
  isDifficulty,
  type Word,
  wordKey,
} from "./word";

/**
 * The words to draw, and the ones players would like to add. The only thing
 * the games share with the CMS – teams, players and drawings never get here.
 *
 * A word is one entry with a field per language, side by side – not
 * Payload's localized fields: those show one language at a time, and what
 * one does here is fill in the other. A suggestion is in one language only,
 * the one it was typed in.
 */

const RULE = "Letters, spaces and hyphens, 2 to 24 characters";

const DIFFICULTY_NAMES = { normal: "Normal", hard: "Hard" };

const languageField = (locale: Locale): Field => ({
  name: locale,
  type: "text",
  label: LOCALE_NAMES[locale],
  index: true,
  validate: (value: unknown, { data }: { data: unknown }) => {
    if (value) return cleanWord(value) ? true : RULE;
    return LOCALES.some((other) => (data as Word | undefined)?.[other])
      ? true
      : "At least one language";
  },
});

export const Words: CollectionConfig = {
  slug: "words",
  labels: { singular: "Word", plural: "Words" },
  access: {
    read: adminOnly,
    create: adminOnly,
    update: adminOnly,
    delete: adminOnly,
  },
  admin: {
    group: "Content",
    useAsTitle: "title",
    defaultColumns: ["title", ...LOCALES, "difficulty", "createdAt"],
    listSearchableFields: ["title"],
    description:
      "What gets drawn in Kritzel-Omen. Everyone sees a word in their own language; one that lacks a language only comes up in teams that don't need it. A change counts from the next round on.",
  },
  defaultSort: "title",
  hooks: {
    beforeValidate: [
      ({ data, originalDoc }) => {
        if (!data) return data;
        const word: Word = {};
        for (const locale of LOCALES) {
          const given = locale in data ? data[locale] : originalDoc?.[locale];
          // Tidied where it is a word – what isn't, the field complains about.
          word[locale] = cleanWord(given) ?? given;
        }
        const title = LOCALES.map((locale) => word[locale])
          .filter(Boolean)
          .join(" · ");
        return { ...data, ...word, title };
      },
    ],
    afterChange: [
      () => forgetWords(),
      // In the list now: nothing left to decide about.
      async ({ doc, req }) => {
        const keys = LOCALES.flatMap((name) =>
          doc[name]
            ? LOCALES.map((locale) => suggestionKey(locale, doc[name]))
            : []
        );
        await req.payload.delete({
          collection: "word-suggestions",
          where: {
            and: [{ status: { equals: "open" } }, { key: { in: keys } }],
          },
          overrideAccess: true,
          req,
        });
      },
    ],
    afterDelete: [() => forgetWords()],
  },
  fields: [
    { type: "row", fields: LOCALES.map(languageField) },
    {
      name: "difficulty",
      type: "select",
      defaultValue: "normal",
      options: DIFFICULTIES.map((value) => ({
        label: DIFFICULTY_NAMES[value],
        value,
      })),
      admin: {
        isClearable: false,
        description:
          "The host picks for each round which words are drawn: normal ones or hard ones.",
      },
    },
    // All languages in one – to list, sort and search by.
    {
      name: "title",
      type: "text",
      label: "Word",
      index: true,
      admin: { hidden: true, disableListColumn: false },
    },
  ],
};

/** Every word there is, by language. */
export const allWords = async (
  payload: PayloadRequest["payload"]
): Promise<(Word & { id: string })[]> => {
  const { docs } = await payload.find({
    collection: "words",
    depth: 0,
    pagination: false,
    overrideAccess: true,
  });
  return docs.map((doc) => ({
    id: String(doc.id),
    ...Object.fromEntries(
      LOCALES.flatMap((locale) => (doc[locale] ? [[locale, doc[locale]]] : []))
    ),
    difficulty: doc.difficulty ?? "normal",
  }));
};

/**
 * POST /api/word-suggestions/:id/accept – with its names in the other
 * languages, as far as they are known, and how hard it is
 * ({ en: "Snail", difficulty: "normal" }) – and …/discard.
 */
const decide = (what: "accept" | "discard"): Endpoint => ({
  path: `/:id/${what}`,
  method: "post",
  handler: async (req) => {
    const refuse = (error: string, status: number) =>
      Response.json({ error }, { status });
    if (!isAdmin(req)) return refuse("Admins only.", 401);

    const { payload } = req;
    const id = String(req.routeParams?.id ?? "");
    const suggestion = await payload
      .findByID({ collection: "word-suggestions", id, overrideAccess: true })
      .catch(() => null);
    if (!suggestion) return refuse("No longer there.", 404);

    if (what === "discard") {
      // Kept, so the same word doesn't come back with the next game.
      await payload.update({
        collection: "word-suggestions",
        id,
        data: { status: "discarded" },
        overrideAccess: true,
      });
      return Response.json({ ok: true });
    }

    const given = ((await req.json?.().catch(() => null)) ?? {}) as Word;
    const word: Word = {
      [suggestion.locale]: suggestion.word,
      difficulty: isDifficulty(given.difficulty) ? given.difficulty : "normal",
    };
    for (const locale of LOCALES) {
      if (locale === suggestion.locale || !given[locale]?.trim()) continue;
      const name = cleanWord(given[locale]);
      if (!name) return refuse(`${LOCALE_NAMES[locale]}: ${RULE}`, 400);
      word[locale] = name;
    }
    // In the list meanwhile: only its missing languages are filled in.
    const key = wordKey(suggestion.word);
    const same = (await allWords(payload)).find(
      (other) => wordKey(other[suggestion.locale] ?? "") === key
    );
    if (same) {
      const { id: known, ...names } = same;
      await payload.update({
        collection: "words",
        id: known,
        data: { ...word, ...names },
        overrideAccess: true,
      });
    } else {
      await payload.create({
        collection: "words",
        data: word,
        overrideAccess: true,
      });
    }
    // With the word in the list it is gone already, unless it was discarded.
    await payload.delete({
      collection: "word-suggestions",
      where: { id: { equals: id } },
      overrideAccess: true,
    });
    return Response.json({ ok: true });
  },
});

export const WordSuggestions: CollectionConfig = {
  slug: "word-suggestions",
  labels: { singular: "Suggested word", plural: "Suggested words" },
  access: {
    read: adminOnly,
    create: nobody,
    update: nobody,
    delete: adminOnly,
  },
  admin: {
    group: "Content",
    useAsTitle: "word",
    defaultColumns: ["word", "locale", "votes", "status", "decide"],
    description:
      "Each game's winning word, in the language it was typed in. “Add” puts it into Words. You can enter the other language here or fill it in there later, and say how hard the word is. “Discard” turns it down for good. Delete the entry to let it be suggested again.",
  },
  defaultSort: ["-status", "-createdAt"],
  endpoints: [decide("accept"), decide("discard")],
  fields: [
    { name: "word", type: "text", required: true },
    {
      name: "locale",
      type: "select",
      label: "Language",
      required: true,
      options: LOCALES.map((value) => ({ label: LOCALE_NAMES[value], value })),
    },
    // Language and word in one (`suggestionKey`): each only once.
    {
      name: "key",
      type: "text",
      required: true,
      unique: true,
      admin: { hidden: true },
    },
    {
      name: "votes",
      type: "number",
      required: true,
      admin: { description: "How many voted for it, over all games." },
    },
    {
      name: "status",
      type: "select",
      required: true,
      defaultValue: "open",
      options: [
        { label: "Open", value: "open" },
        { label: "Discarded", value: "discarded" },
      ],
    },
    {
      name: "decide",
      type: "ui",
      label: "Decide",
      admin: {
        components: {
          Cell: "@/features/words/admin/decide#DecideCell",
          Field: "@/features/words/admin/decide#DecideField",
        },
      },
    },
  ],
};

export const suggestionKey = (locale: Locale, word: string) =>
  `${locale}:${wordKey(word)}`;
