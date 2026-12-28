/**
 * The actions the statistics count – one list for the beacon (client.ts), the
 * route that stores them, the admin and the mail report. Import-free, so the
 * browser can use it too.
 */
const ACTIONS = {
  "team-opened": { en: "Teams opened", de: "Teams eröffnet" },
  "team-joined": { en: "Teams joined", de: "Teams beigetreten" },
  "game-started": { en: "Games started", de: "Spiele gestartet" },
  "game-finished": { en: "Games finished", de: "Spiele beendet" },
  "word-suggested": { en: "Words suggested", de: "Wörter vorgeschlagen" },
} as const;

export type ActionName = keyof typeof ACTIONS;

export type Lang = "de" | "en";

export const ACTION_NAMES = Object.keys(ACTIONS) as ActionName[];

export const isActionName = (value: unknown): value is ActionName =>
  typeof value === "string" && Object.hasOwn(ACTIONS, value);

/** “Games started” – the name itself for anything unknown (older rows). */
export const actionLabel = (name: string, lang: Lang = "en") =>
  isActionName(name) ? ACTIONS[name][lang] : name;

/**
 * The actions by what they are about – for the admin's “What people did” and
 * the mail report alike. Anything not listed here lands in “Other”.
 */
export const ACTION_GROUPS: {
  title: Record<Lang, string>;
  names: ActionName[];
}[] = [
  {
    title: { en: "Teams", de: "Teams" },
    names: ["team-opened", "team-joined"],
  },
  {
    title: { en: "Games", de: "Spiele" },
    names: ["game-started", "game-finished", "word-suggested"],
  },
];

/**
 * Sorts names into the groups, in each group's fixed order – only the names
 * given, groups without any left out. Unknown names (older rows) go last,
 * under “Other”.
 */
export const groupActions = <T extends string>(
  names: readonly T[],
  lang: Lang = "en"
): { title: string; names: T[] }[] => {
  const present = new Set<string>(names);
  const grouped = new Set<string>(ACTION_GROUPS.flatMap((g) => g.names));
  return [
    ...ACTION_GROUPS.map((group) => ({
      title: group.title[lang],
      names: group.names.filter((name) => present.has(name)) as string[] as T[],
    })),
    {
      title: lang === "de" ? "Weitere" : "Other",
      names: names.filter((name) => !grouped.has(name)),
    },
  ].filter((group) => group.names.length > 0);
};
