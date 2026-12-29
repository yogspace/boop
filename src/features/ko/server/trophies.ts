import type { Level } from "../card";
import { unpackInk } from "../ink";
import type { Player, Trophy } from "../protocol";

/** One player's part in one round. */
export type Played = Player & {
  level: Level;
  ink: number[];
  /** How long until they were done (ms) – null: they never said so. */
  took: number | null;
};

/** A struck word: by whom, and who had drawn it (null: nobody). */
export type Strike = { struck: string; by: string | null };

const HARDEST: Level = 3;

/**
 * Who was best at what, once the game is over. Several can share a trophy;
 * one that everybody would get is none.
 */
export const trophiesOf = (
  rounds: readonly Played[],
  strikes: readonly Strike[],
  /** The time there was to draw (ms). */
  drawTime: number
): Trophy[] => {
  const players = new Map<string, Player>(
    rounds.map(({ id, name, color, avatar }) => [
      id,
      { id, name, color, avatar },
    ])
  );
  const of = (id: string) => rounds.filter((round) => round.id === id);

  /** To whoever has the most – `value` is what the trophy says of it. */
  const award = (
    kind: Trophy["kind"],
    score: (id: string) => number,
    value: (most: number) => number = (most) => most
  ): Trophy[] => {
    const scores = [...players.values()].map((player) => ({
      player,
      score: score(player.id),
    }));
    const most = Math.max(0, ...scores.map((one) => one.score));
    const who = scores.flatMap((one) => (one.score === most ? one.player : []));
    if (!most || who.length === players.size) return [];
    return [{ kind, who, value: value(most) }];
  };

  return [
    ...award(
      "hard",
      (id) => of(id).filter(({ level }) => level === HARDEST).length
    ),
    // The most time left, on average: seconds, at least one.
    ...award(
      "quick",
      (id) => {
        const left = of(id).map(({ took }) =>
          Math.max(0, drawTime - (took ?? drawTime))
        );
        return left.reduce((sum, ms) => sum + ms, 0) / left.length;
      },
      (left) => Math.max(1, Math.round((drawTime - left) / 1000))
    ),
    ...award(
      "right",
      (id) => strikes.filter(({ struck, by }) => struck === id && !by).length
    ),
    ...award("busy", (id) =>
      of(id).reduce((sum, { ink }) => sum + unpackInk(ink).size, 0)
    ),
    ...award("riddle", (id) => strikes.filter(({ by }) => by === id).length),
  ];
};
