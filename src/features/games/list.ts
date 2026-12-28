/**
 * The hub's games. Client-safe. Each is a page of its own under its slug –
 * /de/ko – and joins a team with its code: /de/ko?tc=BKRTM. Its rules on the
 * server: registry.ts; its name and words: the dictionary (`games.<slug>`).
 */
export const GAMES = ["ko"] as const;

export type GameSlug = (typeof GAMES)[number];

export const isGame = (value: unknown): value is GameSlug =>
  (GAMES as readonly unknown[]).includes(value);
