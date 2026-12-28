import { type Card, makeCard } from "../card";

/** The cards made lately – a team asks for the same few over and over. */
const KEEP = 200;
const made = new Map<number, Card>();

export const cardOf = (seed: number): Card => {
  const card = made.get(seed) ?? makeCard(seed);
  // To the end: the first is the one not asked for the longest.
  made.delete(seed);
  made.set(seed, card);
  if (made.size > KEEP) made.delete(made.keys().next().value as number);
  return card;
};

/** Seeds are 31 bits. */
export const SEEDS = 2 ** 31;
