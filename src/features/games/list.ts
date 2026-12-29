/**
 * The hub's games. Client-safe. Each is a page of its own under its slug –
 * /de/ko – and joins a team with its code: /de/ko?tc=BKRTM. Its rules on the
 * server: registry.ts; its name and words: the dictionary (`games.<slug>`).
 */
export const GAMES = ["ko"] as const;

export type GameSlug = (typeof GAMES)[number];

/**
 * Each game's colors, beside the players' own: `scheme` is a set of them in
 * styles.css (`data-scheme` on the game's page), `paper` its background once
 * more, for the browser's own bars, `tone` its color on the hub.
 */
export const LOOKS: Record<
  GameSlug,
  { scheme: "blue"; paper: string; tone: string }
> = {
  ko: { scheme: "blue", paper: "#dde8ff", tone: "#2f6fed" },
};

export const isGame = (value: unknown): value is GameSlug =>
  (GAMES as readonly unknown[]).includes(value);
