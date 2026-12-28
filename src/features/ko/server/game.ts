import type { Member } from "@/features/rooms/protocol";
import {
  type Game,
  RoomError,
  type Table,
  type Turn,
} from "@/features/rooms/server/game";
import { cleanWord, type Word, wordIn, wordKey } from "@/features/words/word";
import { DEFAULT_LOCALE, LOCALES, type Locale } from "@/i18n/config";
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
  avatar: number;
  seed: number;
  level: Level;
  word: Word;
  ink: number[];
  done: boolean;
};

type State = {
  phase: Phase;
  /** The countdown to a round: when it ends, and what it goes back to. */
  soon: { at: number; from: "lobby" | "reveal" } | null;
  round: number;
  rounds: number;
  mistakes: number[];
  /** How many started the game – what the limit goes by. */
  size: number;
  /** Everyone's card, kept from round to round. */
  cards: Map<string, { seed: number; level: Level }>;
  hands: Hand[];
  table: { word: Word; by: string | null; struck: string | null }[];
  /** The words had, so none comes twice. */
  used: Set<Word>;
  /** In the language they were typed in. */
  suggestions: { by: string; locale: Locale; word: string | null }[];
  votes: Map<string, number>;
  winner: KoView["winner"];
};

/** Time to get ready for a round. */
const READY_MS = 10_000;

/** Between rounds: when one's looks and card can be changed. */
const LOOSE: Phase[] = ["lobby", "ready", "reveal"];

type Outside = {
  /** The words to play with. */
  words: () => Promise<Word[]>;
  /** Puts the winning word before the admin. */
  suggest: (word: {
    word: string;
    locale: Locale;
    votes: number;
  }) => Promise<Outcome>;
  random?: () => number;
};

/** A word in all its languages – to tell whether two are the same. */
const nameOf = (word: Word) =>
  LOCALES.map((locale) => word[locale] ?? "").join("|");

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

  /**
   * So many words not had yet, all in every language the team reads – and
   * all over again once they run out.
   */
  const drawWords = async (state: State, table: Table, count: number) => {
    const needed = new Set(table.members.map((m) => m.locale));
    const all = (await words()).filter((word) =>
      [...needed].every((locale) => word[locale])
    );
    // By name: the list is read anew now and then.
    const had = (some: Iterable<Word>) => {
      const names = new Set([...some].map(nameOf));
      return all.filter((word) => !names.has(nameOf(word)));
    };
    let fresh = had(state.used);
    if (fresh.length < count) {
      state.used.clear();
      fresh = had(state.hands.map((hand) => hand.word));
    }
    const drawn = shuffled(fresh).slice(0, count);
    if (drawn.length < count) throw new RoomError("failed", 500);
    for (const word of drawn) state.used.add(word);
    return drawn;
  };

  /** Counts down to the next round, for everyone to get ready. */
  const countDown = (state: State, table: Table, from: "lobby" | "reveal") => {
    if (online(table).length < PLAYERS.min) throw new RoomError("fewPlayers");
    state.phase = "ready";
    state.soon = { at: Date.now() + READY_MS, from };
  };

  /** Back to before the countdown – everybody stays. */
  const stop = (state: State) => {
    state.phase = state.soon?.from ?? "lobby";
    state.soon = null;
  };

  const deal = async (state: State, table: Table) => {
    const players = online(table);
    if (players.length < PLAYERS.min) throw new RoomError("fewPlayers");
    const dealt = await drawWords(state, table, players.length);
    if (!state.round) state.size = players.length;
    state.round++;
    state.phase = "draw";
    state.soon = null;
    state.table = [];
    state.hands = players.map((member: Member, i) => ({
      id: member.id,
      name: member.name,
      color: member.color,
      avatar: member.avatar,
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

  const toGuess = async (state: State, table: Table) => {
    for (const hand of state.hands) hand.ink = visible(hand);
    const drawn = state.hands.filter((hand) => hand.ink.length);
    if (drawn.length < PLAYERS.min) throw new RoomError("fewDrawings");
    const others = await drawWords(state, table, drawn.length);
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
    state.suggestions.flatMap(({ by, locale, word }, id) =>
      word ? [{ id, by, locale, word }] : []
    );

  const settle = async (state: State) => {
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
          locale: best.locale,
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

  /** Takes over a drawing as sent. */
  const takeInk = (hand: Hand, action: Record<string, unknown>) => {
    const ink = readInk(action.ink);
    if (!ink) throw new RoomError("unknown");
    hand.ink = ink;
  };

  return {
    slug: "ko",
    maxMembers: PLAYERS.max,
    create: () => ({
      phase: "lobby",
      soon: null,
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
          countDown(state, turn, "lobby");
          return;
        case "stop":
          needHost(turn);
          needPhase(state, "ready");
          stop(state);
          return;

        case "level":
        case "swap": {
          // Between rounds only – the hands have their cards by themselves.
          needPhase(state, ...LOOSE);
          const card = cardFor(state, me);
          if (action.type === "level") {
            if (!isLevel(action.level)) throw new RoomError("unknown");
            card.level = action.level;
          } else card.seed = Math.floor(random() * SEEDS);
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
          if (everyoneDone(state, turn)) await toGuess(state, turn);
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
          const word = state.table[Number(action.id)];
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
          if (state.round < state.rounds) countDown(state, turn, "reveal");
          else {
            state.phase = "suggest";
            state.hands = [];
            state.table = [];
          }
          return;

        case "go":
          needHost(turn);
          needPhase(state, "draw", "suggest", "vote");
          if (state.phase === "draw") await toGuess(state, turn);
          else await settle(state);
          return;

        case "suggest": {
          needPhase(state, "suggest");
          let word: string | null = null;
          if (action.word !== null) {
            word = cleanWord(action.word);
            if (!word) throw new RoomError("badWord");
            const key = wordKey(word);
            const known = [
              ...(await words()).flatMap((w) => Object.values(w)),
              ...state.suggestions.flatMap((s) =>
                s.word && s.by !== me ? [s.word] : []
              ),
            ];
            if (known.some((other) => wordKey(other) === key)) {
              throw new RoomError("knownWord");
            }
          }
          const own = state.suggestions.find((s) => s.by === me);
          const { locale } = turn.members.find((m) => m.id === me) as Member;
          if (own) Object.assign(own, { word, locale });
          else state.suggestions.push({ by: me, locale, word });
          const settled = new Set(state.suggestions.map((s) => s.by));
          if (online(turn).every((m) => settled.has(m.id))) {
            await settle(state);
          }
          return;
        }
        case "vote": {
          needPhase(state, "vote");
          const choice = offered(state).find(({ id }) => id === action.id);
          if (!choice) throw new RoomError("unknown");
          state.votes.set(me, choice.id);
          if (online(turn).every((m) => state.votes.has(m.id))) {
            await settle(state);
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

    loose: (state) => LOOSE.includes(state.phase),
    alarm: (state) => state.soon?.at ?? null,
    ring: async (state, table) => {
      try {
        await deal(state, table);
      } catch (error) {
        // Too few left by now, or no words: as before the countdown.
        stop(state);
        if (!(error instanceof RoomError)) throw error;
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
      const locale =
        table.members.find((m) => m.id === me)?.locale ?? DEFAULT_LOCALE;
      const open = phase === "reveal";
      const shown = phase === "guess" || open;
      return {
        phase,
        startsIn: state.soon && Math.max(0, state.soon.at - Date.now()),
        round: state.round,
        rounds: state.rounds,
        mistakes: state.mistakes,
        // Four rounds: fewer mistakes than players; more rounds, more room.
        limit: Math.ceil((state.size * state.rounds) / 4),
        card: { ...cardFor(state, me) },
        playing: Boolean(own),
        word: own ? wordIn(own.word, locale) : null,
        ink: phase === "draw" ? (own?.ink ?? []) : [],
        players: state.hands.map(({ id, name, color, avatar, done }) => ({
          id,
          name,
          color,
          avatar,
          done,
        })),
        drawings: shown
          ? state.hands.map(({ word, ...hand }) => ({
              id: hand.id,
              name: hand.name,
              color: hand.color,
              avatar: hand.avatar,
              seed: hand.seed,
              level: hand.level,
              ink: hand.ink,
              ...(open && { word: wordIn(word, locale) }),
            }))
          : [],
        table: shown
          ? state.table.map(({ word, by, struck }) => ({
              word: wordIn(word, locale),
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
