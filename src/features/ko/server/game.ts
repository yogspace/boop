import type { Member } from "@/features/rooms/protocol";
import {
  type Game,
  RoomError,
  type Table,
  type Turn,
} from "@/features/rooms/server/game";
import { cleanWord, wordKey } from "@/features/words/word";
import type { Locale } from "@/i18n/config";
import { isLevel, type Level } from "../card";
import { offsets, packInk, readInk, unpackInk } from "../ink";
import {
  type KoView,
  type Outcome,
  type Phase,
  PLAYERS,
  ROUNDS,
} from "../protocol";
import { cardOf, SEEDS } from "./cards";

/**
 * Kritzel-Omen: together, everybody against the lines. Each player gets a
 * word and draws it – only along the dotted lines of their card. Then the
 * words lie open, mixed with as many that nobody drew; in turn, everyone
 * strikes one they think is not in the game. A drawn word struck is a
 * mistake.
 */

type Hand = {
  id: string;
  name: string;
  color: number;
  seed: number;
  level: Level;
  word: string;
  ink: number[];
  done: boolean;
};

type State = {
  phase: Phase;
  round: number;
  rounds: number;
  mistakes: number[];
  /** How many started the game – what the limit goes by. */
  size: number;
  /** Everyone's card, kept from round to round. */
  cards: Map<string, { seed: number; level: Level }>;
  hands: Hand[];
  table: { word: string; by: string | null; struck: string | null }[];
  /** The words had, so none comes twice. */
  used: Set<string>;
  suggestions: { by: string; word: string | null }[];
  votes: Map<string, number>;
  winner: KoView["winner"];
};

type Outside = {
  /** The words of a language. */
  words: (locale: Locale) => Promise<string[]>;
  /** Puts the winning word before the admin. */
  suggest: (word: {
    word: string;
    locale: Locale;
    votes: number;
  }) => Promise<Outcome>;
  random?: () => number;
};

export const createKo = ({
  words,
  suggest,
  random = Math.random,
}: Outside): Game<State> => {
  const shuffled = <T>(items: readonly T[]) => {
    const rest = [...items];
    for (let i = rest.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [rest[i], rest[j]] = [rest[j], rest[i]];
    }
    return rest;
  };

  const cardFor = (state: State, id: string) => {
    const card = state.cards.get(id) ?? {
      seed: Math.floor(random() * SEEDS),
      level: 2 as Level,
    };
    state.cards.set(id, card);
    return card;
  };

  const online = ({ members }: Table) => members.filter((m) => m.online);

  /** So many words not had yet – all over again once they run out. */
  const drawWords = async (state: State, locale: Locale, count: number) => {
    const all = await words(locale);
    let fresh = all.filter((word) => !state.used.has(word));
    if (fresh.length < count) {
      const now = new Set(state.hands.map((hand) => hand.word));
      state.used.clear();
      fresh = all.filter((word) => !now.has(word));
    }
    const drawn = shuffled(fresh).slice(0, count);
    for (const word of drawn) state.used.add(word);
    return drawn;
  };

  const deal = async (state: State, turn: Turn) => {
    const players = online(turn);
    if (players.length < PLAYERS.min) throw new RoomError("fewPlayers");
    const dealt = await drawWords(state, turn.locale, players.length);
    state.round++;
    state.phase = "draw";
    state.table = [];
    state.hands = players.map((member: Member, i) => ({
      id: member.id,
      name: member.name,
      color: member.color,
      ...cardFor(state, member.id),
      word: dealt[i],
      ink: [],
      done: false,
    }));
  };

  /** Only pieces the card shows at this level – the rest was never seen. */
  const visible = (hand: Hand) => {
    const card = cardOf(hand.seed);
    const end = offsets(card)[card.shown[hand.level]];
    return packInk(
      new Set([...unpackInk(hand.ink)].filter((piece) => piece < end))
    );
  };

  const toGuess = async (state: State, locale: Locale) => {
    for (const hand of state.hands) hand.ink = visible(hand);
    const drawn = state.hands.filter((hand) => hand.ink.length);
    if (drawn.length < PLAYERS.min) throw new RoomError("fewDrawings");
    const others = await drawWords(state, locale, drawn.length);
    // Another begins each round.
    const first = (state.round - 1) % drawn.length;
    state.hands = [...drawn.slice(first), ...drawn.slice(0, first)];
    state.table = shuffled([
      ...state.hands.map(({ word, id }) => ({ word, by: id, struck: null })),
      ...others.map((word) => ({ word, by: null, struck: null })),
    ]);
    state.phase = "guess";
  };

  const everyoneDone = (state: State, table: Table) => {
    const there = new Set(online(table).map((m) => m.id));
    return (
      state.hands.length >= PLAYERS.min &&
      state.hands.every((hand) => hand.done || !there.has(hand.id)) &&
      state.hands.filter((hand) => hand.done).length >= PLAYERS.min
    );
  };

  const turnOf = (state: State, { members }: Table) => {
    if (state.phase !== "guess") return null;
    const hand = state.hands[state.table.filter((w) => w.struck).length];
    if (!hand) return null;
    return {
      id: hand.id,
      open: !members.some((m) => m.id === hand.id && m.online),
    };
  };

  const offered = (state: State) =>
    state.suggestions.flatMap(({ by, word }, id) =>
      word ? [{ id, by, word }] : []
    );

  const settle = async (state: State, turn: Turn) => {
    const all = offered(state);
    if (state.phase === "suggest" && all.length) {
      state.phase = "vote";
      return;
    }
    const counted = all.map((entry) => ({
      ...entry,
      votes: [...state.votes.values()].filter((id) => id === entry.id).length,
    }));
    const most = Math.max(0, ...counted.map((entry) => entry.votes));
    if (most > 0) {
      const [best] = shuffled(counted.filter((entry) => entry.votes === most));
      state.winner = {
        word: best.word,
        votes: most,
        outcome: await suggest({
          word: best.word,
          locale: turn.locale,
          votes: most,
        }),
      };
    }
    state.phase = "end";
  };

  const needHost = (turn: Turn) => {
    if (!turn.host) throw new RoomError("host", 403);
  };
  /** Too late, or too early – someone else was faster. */
  const needPhase = (state: State, ...phases: Phase[]) => {
    if (!phases.includes(state.phase)) throw new RoomError("late", 409);
  };
  const handOf = (state: State, me: string) => {
    const hand = state.hands.find(({ id }) => id === me);
    if (!hand) throw new RoomError("late", 409);
    return hand;
  };

  /** Takes over a drawing as sent – if it is one of the card in hand. */
  const takeInk = (hand: Hand, action: Record<string, unknown>) => {
    const ink = readInk(action.ink);
    if (!ink) throw new RoomError("unknown");
    if (action.seed === hand.seed) hand.ink = ink;
  };

  return {
    slug: "ko",
    maxMembers: PLAYERS.max,
    create: () => ({
      phase: "lobby",
      round: 0,
      rounds: ROUNDS.usual,
      mistakes: [],
      size: 0,
      cards: new Map(),
      hands: [],
      table: [],
      used: new Set(),
      suggestions: [],
      votes: new Map(),
      winner: null,
    }),

    act: async (state, action, turn) => {
      const { me } = turn;
      switch (action.type) {
        case "rounds": {
          needHost(turn);
          needPhase(state, "lobby");
          const { rounds } = action;
          if (
            !Number.isInteger(rounds) ||
            (rounds as number) < ROUNDS.min ||
            (rounds as number) > ROUNDS.max
          ) {
            throw new RoomError("unknown");
          }
          state.rounds = rounds as number;
          return;
        }
        case "start":
          needHost(turn);
          needPhase(state, "lobby");
          await deal(state, turn);
          state.size = state.hands.length;
          return;

        case "level":
        case "swap": {
          needPhase(state, "lobby", "draw");
          const card = cardFor(state, me);
          const hand = state.hands.find(
            ({ id }) => state.phase === "draw" && id === me
          );
          if (hand?.done) throw new RoomError("late", 409);
          if (action.type === "level") {
            if (!isLevel(action.level)) throw new RoomError("unknown");
            card.level = action.level;
          } else {
            card.seed = Math.floor(random() * SEEDS);
            if (hand) hand.ink = [];
          }
          if (hand) Object.assign(hand, card);
          return;
        }

        case "ink": {
          // Late ones – sent just before “done” – are no trouble.
          const hand = state.hands.find(({ id }) => id === me);
          if (state.phase === "draw" && hand && !hand.done) {
            takeInk(hand, action);
          }
          return "quiet";
        }
        case "done": {
          needPhase(state, "draw");
          const hand = handOf(state, me);
          takeInk(hand, action);
          if (!visible(hand).length) throw new RoomError("empty");
          hand.done = true;
          if (everyoneDone(state, turn)) await toGuess(state, turn.locale);
          return;
        }
        case "undone":
          needPhase(state, "draw");
          handOf(state, me).done = false;
          return;

        case "strike": {
          needPhase(state, "guess");
          handOf(state, me);
          const now = turnOf(state, turn);
          if (!now || (now.id !== me && !now.open)) {
            throw new RoomError("notYou", 409);
          }
          const word = state.table.find((w) => w.word === action.word);
          if (!word || word.struck) throw new RoomError("late", 409);
          if (word.by === me) throw new RoomError("ownWord");
          word.struck = me;
          if (!turnOf(state, turn)) {
            state.mistakes.push(
              state.table.filter((w) => w.struck && w.by).length
            );
            state.phase = "reveal";
          }
          return;
        }

        case "next":
          needHost(turn);
          needPhase(state, "reveal");
          if (state.round < state.rounds) await deal(state, turn);
          else state.phase = "suggest";
          return;

        case "go":
          needHost(turn);
          needPhase(state, "draw", "suggest", "vote");
          if (state.phase === "draw") await toGuess(state, turn.locale);
          else await settle(state, turn);
          return;

        case "suggest": {
          needPhase(state, "suggest");
          let word: string | null = null;
          if (action.word !== null) {
            word = cleanWord(action.word);
            if (!word) throw new RoomError("badWord");
            const key = wordKey(word);
            const known = [
              ...(await words(turn.locale)),
              ...state.suggestions.flatMap((s) =>
                s.word && s.by !== me ? [s.word] : []
              ),
            ];
            if (known.some((other) => wordKey(other) === key)) {
              throw new RoomError("knownWord");
            }
          }
          const own = state.suggestions.find((s) => s.by === me);
          if (own) own.word = word;
          else state.suggestions.push({ by: me, word });
          const settled = new Set(state.suggestions.map((s) => s.by));
          if (online(turn).every((m) => settled.has(m.id))) {
            await settle(state, turn);
          }
          return;
        }
        case "vote": {
          needPhase(state, "vote");
          const choice = offered(state).find(({ id }) => id === action.id);
          if (!choice) throw new RoomError("unknown");
          state.votes.set(me, choice.id);
          if (online(turn).every((m) => state.votes.has(m.id))) {
            await settle(state, turn);
          }
          return;
        }

        case "again":
          needHost(turn);
          needPhase(state, "end");
          Object.assign(state, {
            phase: "lobby",
            round: 0,
            mistakes: [],
            hands: [],
            table: [],
            suggestions: [],
            votes: new Map(),
            winner: null,
          } satisfies Partial<State>);
          return;

        default:
          throw new RoomError("unknown");
      }
    },

    left: (state, id, table) => {
      state.cards.delete(id);
      // Their drawing leaves with them only while nobody has seen it.
      if (state.phase === "draw") {
        state.hands = state.hands.filter((hand) => hand.id !== id);
        if (!table.members.length) state.phase = "lobby";
      }
    },

    view: (state, me, table): KoView => {
      const { phase } = state;
      const own = state.hands.find(({ id }) => id === me);
      const open = phase === "reveal";
      const shown = phase === "guess" || open;
      return {
        phase,
        round: state.round,
        rounds: state.rounds,
        mistakes: state.mistakes,
        // Four rounds: fewer mistakes than players; more rounds, more room.
        limit: Math.ceil((state.size * state.rounds) / 4),
        card: { ...cardFor(state, me) },
        playing: Boolean(own),
        word: own?.word ?? null,
        ink: phase === "draw" ? (own?.ink ?? []) : [],
        players: state.hands.map(({ id, name, color, done }) => ({
          id,
          name,
          color,
          done,
        })),
        drawings: shown
          ? state.hands.map(({ id, name, color, seed, level, ink, word }) => ({
              id,
              name,
              color,
              seed,
              level,
              ink,
              ...(open && { word }),
            }))
          : [],
        table: shown
          ? state.table.map(({ word, by, struck }) => ({
              word,
              mine: by === me,
              struck,
              ...(open && { by }),
            }))
          : [],
        turn: turnOf(state, table),
        settled:
          phase === "suggest"
            ? state.suggestions.map((s) => s.by)
            : phase === "vote"
              ? [...state.votes.keys()]
              : [],
        suggestions:
          phase === "suggest"
            ? []
            : offered(state).map(({ id, by, word }) => ({
                id,
                word,
                mine: by === me,
                ...(phase === "end" && {
                  votes: [...state.votes.values()].filter((v) => v === id)
                    .length,
                }),
              })),
        vote: state.votes.get(me) ?? null,
        winner: state.winner,
      };
    },
  };
};
