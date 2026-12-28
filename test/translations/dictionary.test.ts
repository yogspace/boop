import type { Field } from "payload";
import { afterEach, describe, expect, it } from "vitest";
import {
  TRANSLATION_DEFAULTS,
  TRANSLATION_KEYS,
} from "../../src/features/translations/defaults";
import {
  buildTree,
  storedPath,
  translationFields,
} from "../../src/features/translations/tree";
import { LOCALES } from "../../src/i18n/config";
import {
  CODE_ONLY,
  CODE_TEXTS,
  dictionaryOf,
  fits,
  PLACEHOLDERS,
  setTexts,
  usableTexts,
} from "../../src/i18n/dictionaries";
import { checkPlaceholders } from "../../src/i18n/template";

/** The stored paths the global's fields lead to. */
const pathsOf = (fields: Field[], prefix = ""): string[] =>
  fields.flatMap((field) => {
    if (field.type === "collapsible") return pathsOf(field.fields, prefix);
    if (field.type === "group" && "name" in field) {
      return pathsOf(field.fields, `${prefix}${field.name}.`);
    }
    return "name" in field ? [`${prefix}${field.name}`] : [];
  });

const NONE = { known: [], required: [] };

afterEach(() => setTexts({}));

describe("the dictionary in the CMS", () => {
  it("has every text as a field, no two keys in one place", () => {
    expect(() => buildTree(TRANSLATION_KEYS)).not.toThrow();
    const fields = translationFields(
      TRANSLATION_KEYS,
      TRANSLATION_DEFAULTS,
      PLACEHOLDERS
    );
    const paths = pathsOf(fields);
    expect(paths.sort()).toEqual(TRANSLATION_KEYS.map(storedPath).sort());
    expect(new Set(paths).size).toBe(paths.length);
  });

  it("has them all, lists and templates included", () => {
    expect(TRANSLATION_KEYS.length).toBeGreaterThan(100);
    expect(TRANSLATION_KEYS).toContain("ko.how.2");
    expect(TRANSLATION_KEYS).toContain("games.ko.name");
    expect(TRANSLATION_KEYS).toContain("ko.revealTitle.many");
    expect(TRANSLATION_KEYS).toContain("rooms.errors.gone");
  });

  it("has English for every German key – lists as long", () => {
    expect(Object.keys(CODE_TEXTS.en)).toEqual(Object.keys(CODE_TEXTS.de));
  });

  it("has code texts that pass their own check, in both languages", () => {
    const misfits = LOCALES.flatMap((locale) =>
      Object.entries(CODE_TEXTS[locale])
        .filter(
          ([key, text]) =>
            checkPlaceholders(text, PLACEHOLDERS[key] ?? NONE) !== true
        )
        .map(([key]) => `${locale}:${key}`)
    );
    expect(misfits).toEqual([]);
  });

  // A function written by hand stays in the code, outside the CMS – until
  // it is a template (i18n/template.ts).
  for (const key of CODE_ONLY) {
    it.todo(`${key}: still a function – make it a template`);
  }
});

describe("the texts in use", () => {
  it("are the code's to begin with", () => {
    const t = dictionaryOf("de");
    expect(t.rooms.doorTitle("BKRTM")).toBe("Team BKRTM");
    expect(t.ko.votes(1)).toBe("1 Stimme");
    expect(t.ko.votes(3)).toBe("3 Stimmen");
    expect(t.ko.how).toHaveLength(3);
    expect(dictionaryOf("en").ko.levels[0]).toBe("easy");
  });

  it("are the CMS's where it has one that fits", () => {
    setTexts({
      de: {
        "ko.start": "Kritzelt los!",
        "ko.levels.0": "babyleicht",
        "ko.votes.many": "{n} Leute dafür",
      },
      en: { "rooms.doorTitle": "Crew {code}" },
    });
    const { ko } = dictionaryOf("de");
    expect(ko.start).toBe("Kritzelt los!");
    expect(ko.levels[0]).toBe("babyleicht");
    expect(ko.levels[1]).toBe("mittel");
    expect(ko.votes(3)).toBe("3 Leute dafür");
    expect(ko.votes(1)).toBe("1 Stimme");
    expect(dictionaryOf("en").rooms.doorTitle("X")).toBe("Crew X");
    expect(dictionaryOf("en").ko.start).toBe("Let's go");
  });

  it("fall back to the code's where the CMS's doesn't fit", () => {
    setTexts({
      de: {
        "rooms.doorTitle": "Team {kode}",
        "ko.votes.many": "Ein paar Stimmen",
        "ko.start": "   ",
        "ko.gone": "Weg",
        "ko.levels.3": "unmöglich",
      },
    });
    const t = dictionaryOf("de");
    expect(t.rooms.doorTitle("X")).toBe("Team X");
    expect(t.ko.votes(3)).toBe("3 Stimmen");
    expect(t.ko.start).toBe("Los geht's");
    expect(t.ko.levels).toHaveLength(3);
    expect(t.ko).not.toHaveProperty("gone");
  });

  it("a page carries only what differs from the code and fits", () => {
    expect(
      usableTexts({
        de: {
          "ko.start": "Los geht's",
          "ko.pen": "Marker",
          "rooms.doorTitle": "Team {wer}",
          nope: "x",
        },
        en: {},
        fr: { "ko.pen": "Feutre" },
      })
    ).toEqual({ de: { "ko.pen": "Marker" } });
    expect(usableTexts(null)).toEqual({});
    expect(fits("rooms.doorTitle", "Crew {code}")).toBe(true);
    expect(fits("rooms.doorTitle", "Crew")).toBe(false);
  });

  it("stay the same object while the texts do", () => {
    setTexts({ de: { "ko.pen": "Marker" } });
    const first = dictionaryOf("de");
    setTexts({ de: { "ko.pen": "Marker" } });
    expect(dictionaryOf("de")).toBe(first);
    setTexts({ de: { "ko.pen": "Edding" } });
    expect(dictionaryOf("de")).not.toBe(first);
    expect(dictionaryOf("de").ko.pen).toBe("Edding");
  });
});
