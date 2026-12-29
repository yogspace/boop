import type { Member } from "@/features/rooms/protocol";
import {
  type Game,
  RoomError,
  type Table,
  type Turn,
} from "@/features/rooms/server/game";
import {
  cleanWord,
  type Difficulty,
  difficultyOf,
  isDifficulty,
  isKnown,
  type Word,
  wordIn,
  wordKey,
} from "@/features/words/word";
import { DEFAULT_LOCALE, LOCALES, type Locale } from "@/i18n/config";
import { isAngle, isLevel, type Level } from "../card";
import { packInk, packPaint, readInk, seenInk, unpackInk } from "../ink";
import {
  CHANCE,
  DRAW_TIME,
  IDEAS,
  type KoPass,
  type KoView,
  type Outcome,
  type Phase,
  PLAYERS,
  type Player,
  ROUNDS,
} from "../protocol";
import { cardOf, SEEDS } from "./cards";
import { type Strike, trophiesOf } from "./trophies";

/**
 * Kritzel-Omen: together, everybody against the lines. Each player gets a
 * word and draws it – only along the dotted lines of their card. Then the
 * words lie open, mixed with as many that nobody drew; in turn, everyone
 * strikes one they think is not in the game. A drawn word struck is a
 * mistake.
 *
 * Every phase has its time, so nobody waits for someone who fell asleep:
 * whoever does nothing at all while the time to draw runs is out. The host can
 * pause between rounds – then no clock runs.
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
  /** How far they turned their card, for this one drawing. */
  angle: number;
  done: boolean;
  /** So long after the words were dealt (ms). */
  took: number | null;
};

type State = {
  phase: Phase;
  /** When the time for this phase – or turn – is up. Null: no clock runs. */
  until: number | null;
  /** The host wants a break: from the end of this round on, no clock runs. */
  paused: boolean;
  /** What a countdown goes back to when it is called off. */
  from: "lobby" | "reveal";
  round: number;
  rounds: number;
  /** The time to draw, in seconds. */
  drawTime: number;
  /** Which words the game has. */
  difficulty: Difficulty;
  mistakes: number[];
  /** How many started the game – what the limit goes by. */
  size: number;
  /** Everyone's card, kept from round to round. */
  cards: Map<string, { seed: number; level: Level }>;
  hands: Hand[];
  table: { word: Word; by: string | null; struck: string | null }[];
  /** Every round's drawings, for the end. */
  gallery: (Hand & { round: number })[];
  /** … and every word struck, for the trophies. */
  strikes: Strike[];
  trophies: KoView["trophies"];
  /** When this round's words were dealt. */
  dealtAt: number;
  /** Who was in the team as the round began, and who did something in it. */
  there: string[];
  active: Set<string>;
  /** Who fell asleep in this round – by name, they are gone. */
  asleep: string[];
  /** Why the game is back in the lobby. */
  note: KoView["note"];
  /** The words had, so none comes twice. */
  used: Set<Word>;
  /** In the language they were typed in. */
  suggestions: { by: Player; locale: Locale; word: string }[];
  votes: Map<string, number>;
  winner: KoView["winner"];
  /** The lobby's card: each piece's color. */
  paint: Map<number, number>;
  /** Counts on for as long as there is the room. */
  strokes: number;
};

/**
 * The time each phase has; in “guess”, each turn. Drawing has what the host
 * sets, the others have no end.
 */
const READY_MS = 10_000;
const TIMES: Partial<Record<Phase, number>> = {
  ready: READY_MS,
  guess: 90_000,
  reveal: 60_000,
};
/** The vote on a new word ends this long after its first vote … */
const VOTE_MS = 60_000;
/** … or this long after everyone there has voted. */
const VOTED_MS = 10_000;
/** On top for drawing: the last strokes are still on their way. */
const LATE_MS = 1500;

/** Where a pause holds the clock – never in the middle of a round. */
const PAUSES: Phase[] = ["reveal"];

/** Between rounds: when one's card can be changed. */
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
   * So many words not had yet, as hard as the host wants them and all in
   * every language the team reads – and all over again once they run out.
   */
  const drawWords = async (state: State, table: Table, count: number) => {
    const needed = new Set(table.members.map((m) => m.locale));
    const all = (await words()).filter(
      (word) =>
        difficultyOf(word) === state.difficulty &&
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

  /** A round after this one: its countdown is part of the time between. */
  const more = (state: State) => state.round < state.rounds;

  /** Winds up the clock of the phase – or leaves it, in a pause. */
  const wind = (state: State) => {
    const { phase, paused } = state;
    let time = TIMES[phase];
    if (phase === "draw") time = state.drawTime * 1000 + LATE_MS;
    if (phase === "reveal" && time && more(state)) time -= READY_MS;
    const held = paused && PAUSES.includes(phase);
    state.until = time && !held ? Date.now() + time : null;
  };
  /** The time left as people see it: up to the next round, or to draw. */
  const leftOf = (state: State) => {
    const { until, phase } = state;
    if (!until) return null;
    let left = until - Date.now();
    if (phase === "draw") left -= LATE_MS;
    if (phase === "reveal" && more(state)) left += READY_MS;
    return Math.max(0, left);
  };
  const enter = (state: State, phase: Phase) => {
    state.phase = phase;
    wind(state);
  };

  /** Counts down to the next round, for everyone to get ready. */
  const countDown = (state: State, table: Table, from: State["from"]) => {
    if (online(table).length < PLAYERS.min) throw new RoomError("fewPlayers");
    state.from = from;
    state.paused = false;
    state.note = null;
    enter(state, "ready");
    // At hand by the time they are dealt.
    words().catch(() => undefined);
  };

  /**
   * Back to before the countdown – everybody stays. Between rounds that is a
   * pause: it takes the host to go on.
   */
  const stop = (state: State) => {
    state.paused = state.from === "reveal";
    enter(state, state.from);
  };

  /** Back to the lobby, for a new game. */
  const reset = (state: State, note: State["note"] = null) => {
    Object.assign(state, {
      paused: false,
      note,
      round: 0,
      mistakes: [],
      hands: [],
      table: [],
      gallery: [],
      strikes: [],
      trophies: [],
      suggestions: [],
      votes: new Map(),
      winner: null,
      paint: new Map(),
      strokes: state.strokes + 1,
    } satisfies Partial<State>);
    enter(state, "lobby");
  };

  const deal = async (state: State, table: Table) => {
    const players = online(table);
    if (players.length < PLAYERS.min) throw new RoomError("fewPlayers");
    const dealt = await drawWords(state, table, players.length);
    if (!state.round) state.size = players.length;
    state.round++;
    state.dealtAt = Date.now();
    state.table = [];
    state.there = table.members.map((m) => m.id);
    state.active = new Set();
    state.asleep = [];
    state.note = null;
    state.hands = players.map((member: Member, i) => ({
      id: member.id,
      name: member.name,
      color: member.color,
      avatar: member.avatar,
      ...cardFor(state, member.id),
      word: dealt[i],
      ink: [],
      angle: 0,
      done: false,
      took: null,
    }));
    enter(state, "draw");
  };

  /** Only what the card shows, as it lies – the rest nobody can see. */
  const visible = ({ seed, level, angle, ink }: Hand) =>
    packInk(seenInk(cardOf(seed), level, angle, unpackInk(ink)));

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
    enter(state, "guess");
  };

  const sendOut = (
    state: State,
    { members, dismiss }: Table,
    ids: string[]
  ) => {
    for (const { id, name } of members) {
      if (!ids.includes(id)) continue;
      state.asleep.push(name);
      dismiss(id);
    }
  };

  /**
   * Too few drawings to guess: the round once more, with whoever is there.
   * With too few people, the game is over.
   */
  const repeat = (state: State, table: Table, there: number) => {
    if (there < PLAYERS.min) {
      reset(state, "fewPlayers");
      return;
    }
    state.round--;
    state.hands = [];
    state.table = [];
    state.from = state.round ? "reveal" : "lobby";
    try {
      countDown(state, table, state.from);
    } catch {
      stop(state);
    }
    state.note = "fewDrawings";
  };

  /** The time to draw is up: on with what there is, without the sleepers. */
  const timeUp = async (state: State, table: Table) => {
    const idle = state.hands.flatMap(({ id }) =>
      state.active.has(id) ? [] : [id]
    );
    sendOut(state, table, idle);
    if (state.hands.filter((hand) => visible(hand).length).length >= 2) {
      await toGuess(state, table);
    } else {
      const there = table.members.filter(({ id }) => !idle.includes(id));
      repeat(state, table, there.length);
    }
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

  /** On to the next turn – or, after the last one, to who drew what. */
  const struck = (state: State, table: Table) => {
    if (turnOf(state, table)) {
      wind(state);
      return;
    }
    state.mistakes.push(state.table.filter((w) => w.struck && w.by).length);
    state.strikes.push(
      ...state.table.flatMap(({ struck, by }) => (struck ? { struck, by } : []))
    );
    const { round } = state;
    state.gallery.push(...state.hands.map((hand) => ({ ...hand, round })));
    // Away from beginning to end: they missed a whole round.
    sendOut(
      state,
      table,
      table.members
        .filter(
          ({ id, online }) =>
            !online && state.there.includes(id) && !state.active.has(id)
        )
        .map(({ id }) => id)
    );
    enter(state, "reveal");
  };

  const onward = (state: State, table: Table) => {
    if (more(state)) countDown(state, table, "reveal");
    else {
      state.hands = [];
      state.table = [];
      state.paused = false;
      state.trophies = trophiesOf(
        state.gallery,
        state.strikes,
        state.drawTime * 1000
      );
      enter(state, "end");
    }
  };

  const votersOf = (state: State, id: number) =>
    [...state.votes].flatMap(([voter, choice]) => (choice === id ? voter : []));

  /** Puts the word with the most votes before the admin – once per game. */
  const handIn = async (state: State): Promise<KoView["winner"]> => {
    if (state.winner) return state.winner;
    const counted = state.suggestions.map((entry, id) => ({
      ...entry,
      id,
      votes: votersOf(state, id).length,
    }));
    const most = Math.max(0, ...counted.map(({ votes }) => votes));
    if (!most) return null;
    const [{ id, word, locale, votes }] = shuffled(
      counted.filter((entry) => entry.votes === most)
    );
    return { id, votes, outcome: await suggest({ word, locale, votes }) };
  };

  /** The vote's clock: runs from the first vote on, and out once all voted. */
  const windVote = (state: State, table: Table) => {
    if (!state.votes.size) {
      state.until = null;
      return;
    }
    const all = online(table).every(({ id }) => state.votes.has(id));
    const now = Date.now();
    state.until = Math.min(
      state.until ?? now + VOTE_MS,
      now + (all ? VOTED_MS : VOTE_MS)
    );
  };

  /** Before the game, up to the end of its countdown. */
  const isBefore = ({ phase, from }: State) =>
    phase === "lobby" || (phase === "ready" && from === "lobby");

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
    if (!ink || !isAngle(action.angle)) throw new RoomError("unknown");
    hand.ink = ink;
    hand.angle = action.angle;
  };

  return {
    slug: "ko",
    maxMembers: PLAYERS.max,
    create: () => ({
      phase: "lobby",
      until: null,
      paused: false,
      from: "lobby",
      round: 0,
      rounds: ROUNDS.usual,
      drawTime: DRAW_TIME.usual,
      difficulty: "normal",
      mistakes: [],
      size: 0,
      cards: new Map(),
      hands: [],
      table: [],
      gallery: [],
      strikes: [],
      trophies: [],
      dealtAt: 0,
      there: [],
      active: new Set(),
      asleep: [],
      note: null,
      used: new Set(),
      suggestions: [],
      votes: new Map(),
      winner: null,
      paint: new Map(),
      strokes: 0,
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
        case "time": {
          needHost(turn);
          needPhase(state, "lobby");
          const seconds = Number(action.seconds);
          if (
            !Number.isInteger(seconds / DRAW_TIME.step) ||
            seconds < DRAW_TIME.min ||
            seconds > DRAW_TIME.max
          ) {
            throw new RoomError("unknown");
          }
          state.drawTime = seconds;
          return;
        }
        case "difficulty":
          needHost(turn);
          needPhase(state, "lobby");
          if (!isDifficulty(action.difficulty)) throw new RoomError("unknown");
          state.difficulty = action.difficulty;
          return;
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
        case "pause":
          needHost(turn);
          needPhase(state, "draw", "guess", ...PAUSES);
          state.paused = action.on === true;
          // In the middle of a round it only takes note.
          if (PAUSES.includes(state.phase)) wind(state);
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

        case "paint": {
          // Late ones, as the game begins, are no trouble.
          if (!isBefore(state)) return "quiet";
          const ink = readInk(action.ink);
          const by = turn.members.find(({ id }) => id === me);
          if (!ink || !by) throw new RoomError("unknown");
          const { color } = by;
          for (const piece of unpackInk(ink)) state.paint.set(piece, color);
          state.strokes++;
          const { strokes } = state;
          return { pass: { strokes, by: me, color, ink } satisfies KoPass };
        }

        case "here":
          if (state.phase === "draw") state.active.add(me);
          return "quiet";
        case "ink": {
          // Late ones – sent just before “done” – are no trouble.
          const hand = state.hands.find(({ id }) => id === me);
          if (state.phase === "draw" && hand && !hand.done) {
            const had = hand.ink.length;
            takeInk(hand, action);
            if (had || hand.ink.length) state.active.add(me);
          }
          return "quiet";
        }
        case "done": {
          needPhase(state, "draw");
          const hand = handOf(state, me);
          takeInk(hand, action);
          if (!visible(hand).length) throw new RoomError("empty");
          state.active.add(me);
          hand.done = true;
          hand.took = Date.now() - state.dealtAt;
          if (everyoneDone(state, turn)) await toGuess(state, turn);
          return;
        }
        case "undone":
          needPhase(state, "draw");
          Object.assign(handOf(state, me), { done: false, took: null });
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
          struck(state, turn);
          return;
        }

        case "next":
          needHost(turn);
          needPhase(state, "reveal");
          state.paused = false;
          onward(state, turn);
          return;

        case "go":
          needHost(turn);
          needPhase(state, "draw");
          await toGuess(state, turn);
          return;

        case "suggest": {
          needPhase(state, "end");
          if (state.winner) throw new RoomError("late", 409);
          const { locale, id, name, color, avatar } = turn.members.find(
            (m) => m.id === me
          ) as Member;
          const own = state.suggestions.filter(({ by }) => by.id === me);
          if (own.length >= IDEAS) throw new RoomError("late", 409);
          const word = cleanWord(action.word);
          if (!word) throw new RoomError("badWord");
          const key = wordKey(word);
          if (
            state.suggestions.some((s) => wordKey(s.word) === key) ||
            isKnown(word, await words())
          ) {
            throw new RoomError("knownWord");
          }
          state.suggestions.push({
            by: { id, name, color, avatar },
            locale,
            word,
          });
          return;
        }
        case "vote": {
          needPhase(state, "end");
          if (state.winner) throw new RoomError("late", 409);
          if (action.id === null) state.votes.delete(me);
          else if (state.suggestions[Number(action.id)]) {
            state.votes.set(me, Number(action.id));
          } else throw new RoomError("unknown");
          windVote(state, turn);
          return;
        }

        case "again":
          needHost(turn);
          needPhase(state, "end");
          // The vote ends with it, whoever leads has won. Nobody waits for that.
          handIn(state).catch(() => undefined);
          reset(state);
          return;

        default:
          throw new RoomError("unknown");
      }
    },

    // Who one is, is settled as the game begins.
    loose: isBefore,
    // Not while a word would be given away.
    chats: ({ phase }) => phase !== "draw" && phase !== "guess",
    alarm: (state) => state.until,
    ring: async (state, table) => {
      switch (state.phase) {
        case "ready":
          try {
            await deal(state, table);
          } catch (error) {
            // Too few there by now, or no words: as before the countdown.
            stop(state);
            if (!(error instanceof RoomError)) throw error;
            if (error.reason === "fewPlayers") state.note = "fewPlayers";
          }
          return;
        case "draw":
          await timeUp(state, table);
          return;
        case "guess": {
          // Missed one's turn: chance strikes.
          const hand = state.hands.find(
            ({ id }) => id === turnOf(state, table)?.id
          );
          const [word] = shuffled(
            state.table.filter((w) => !w.struck && w.by !== hand?.id)
          );
          if (word) word.struck = CHANCE;
          struck(state, table);
          return;
        }
        case "reveal":
          try {
            onward(state, table);
          } catch (error) {
            // Too few there just now: wait for them.
            if (!(error instanceof RoomError)) throw error;
            state.paused = true;
            wind(state);
          }
          return;
        case "end":
          state.until = null;
          state.winner = await handIn(state);
          return;
        default:
          state.until = null;
      }
    },

    left: async (state, id, table) => {
      state.cards.delete(id);
      const { phase } = state;
      // Their drawing leaves with them only while nobody has seen it.
      if (phase === "draw") {
        state.hands = state.hands.filter((hand) => hand.id !== id);
      }
      const playing = ["ready", "draw", "guess", "reveal"].includes(phase);
      const { length } = table.members;
      if (playing && length < PLAYERS.min) reset(state, "fewPlayers");
      else if (phase === "draw" && state.hands.length < PLAYERS.min) {
        repeat(state, table, length);
      }
      // They were the last one everybody waited for.
      else if (phase === "draw" && everyoneDone(state, table)) {
        await toGuess(state, table);
      }
    },

    view: (state, me, table): KoView => {
      const { phase } = state;
      const own = state.hands.find(({ id }) => id === me);
      const locale =
        table.members.find((m) => m.id === me)?.locale ?? DEFAULT_LOCALE;
      // Up to the next round's start: the countdown doesn't hide it.
      const open =
        phase === "reveal" || (phase === "ready" && state.from === "reveal");
      const shown = phase === "guess" || open;
      return {
        phase,
        timeLeft: leftOf(state),
        paused: state.paused,
        asleep: state.asleep,
        note: state.note,
        round: state.round,
        rounds: state.rounds,
        drawTime: state.drawTime,
        difficulty: state.difficulty,
        mistakes: state.mistakes,
        // Four rounds: fewer mistakes than players; more rounds, more room.
        limit: Math.ceil((state.size * state.rounds) / 4),
        card: { ...cardFor(state, me) },
        paint: isBefore(state)
          ? { strokes: state.strokes, runs: packPaint(state.paint) }
          : null,
        playing: Boolean(own),
        word: own ? wordIn(own.word, locale) : null,
        ink: phase === "draw" ? (own?.ink ?? []) : [],
        angle: phase === "draw" ? (own?.angle ?? 0) : 0,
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
              angle: hand.angle,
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
        gallery:
          phase === "end"
            ? state.gallery.map(({ word, round, ...hand }) => ({
                id: hand.id,
                name: hand.name,
                color: hand.color,
                avatar: hand.avatar,
                seed: hand.seed,
                level: hand.level,
                angle: hand.angle,
                ink: hand.ink,
                word: wordIn(word, locale),
                round,
              }))
            : [],
        trophies: state.trophies,
        turn: turnOf(state, table),
        suggestions: state.suggestions.map(({ by, word }, id) => ({
          id,
          word,
          by,
          voters: votersOf(state, id),
        })),
        winner: state.winner,
      };
    },
  };
};
