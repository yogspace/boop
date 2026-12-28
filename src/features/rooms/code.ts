/**
 * Team codes – what people read out to each other. Client-safe. No vowels
 * (so no words come out) and nothing that looks or sounds like something
 * else (I, L, O, 0, 1).
 */
const LETTERS = "BCDFGHJKMNPQRSTVWXZ";

export const CODE_LENGTH = 5;

/** The address's parameter: /ko?tc=BKRTM. */
export const CODE_PARAM = "tc";

/** A code from random numbers in 0–1 (exclusive). */
export const makeCode = (random: () => number) =>
  Array.from(
    { length: CODE_LENGTH },
    () => LETTERS[Math.floor(random() * LETTERS.length)]
  ).join("");

/** As typed or pasted: capital letters only, at most as long as a code. */
export const cleanCode = (value: unknown) =>
  typeof value === "string"
    ? value
        .toUpperCase()
        .replace(/[^A-Z]/g, "")
        .slice(0, CODE_LENGTH)
    : "";

export const isCode = (value: string) =>
  value.length === CODE_LENGTH && [...value].every((c) => LETTERS.includes(c));
