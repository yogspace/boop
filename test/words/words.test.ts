import { describe, expect, it } from "vitest";
import { DEFAULT_WORDS, WORD_LISTS } from "@/features/words/defaults";
import { cleanWord, isKnown, wordIn, wordKey } from "@/features/words/word";
import { LOCALES } from "@/i18n/config";

describe("a word", () => {
  it("is tidied, and refused when it isn't one", () => {
    expect(cleanWord("  Eis   am Stiel ")).toBe("Eis am Stiel");
    expect(cleanWord("U-Boot")).toBe("U-Boot");
    expect(cleanWord("Käse")).toBe("Käse");
    for (const bad of [
      "x",
      "a".repeat(25),
      "<b>",
      "123",
      "a--b",
      "",
      7,
      null,
    ]) {
      expect(cleanWord(bad)).toBeNull();
    }
  });

  it("is the same however it is written", () => {
    expect(wordKey("U-Boot")).toBe(wordKey("u boot"));
    expect(wordKey("Ka\u0308se")).toBe(wordKey("KÄSE"));
  });

  it("is known by its name in any language", () => {
    const words = [{ de: "Schnecke", en: "Snail" }, { de: "U-Boot" }];
    for (const word of ["schnecke", "SNAIL", "u boot"]) {
      expect(isKnown(word, words)).toBe(true);
    }
    expect(isKnown("Wal", words)).toBe(false);
  });

  it("shows in another language where its own is missing", () => {
    expect(wordIn({ de: "Wal", en: "Whale" }, "en")).toBe("Whale");
    expect(wordIn({ de: "Wal" }, "en")).toBe("Wal");
  });
});

describe("the code's words", () => {
  it("are as many in every language, enough for a game", () => {
    for (const { de, en } of Object.values(WORD_LISTS)) {
      expect(en).toHaveLength(de.length);
      // Six rounds with eight players, twice as many words on the table.
      expect(de.length).toBeGreaterThanOrEqual(96);
    }
    expect(DEFAULT_WORDS.filter((w) => w.difficulty === "hard")).toHaveLength(
      WORD_LISTS.hard.de.length
    );
  });

  it("are all words, and none is there twice", () => {
    for (const list of LOCALES.map((locale) =>
      Object.values(WORD_LISTS).flatMap((lists) => lists[locale])
    )) {
      expect(list.filter((word) => cleanWord(word) !== word)).toEqual([]);
      expect(new Set(list.map(wordKey)).size).toBe(list.length);
    }
  });
});
