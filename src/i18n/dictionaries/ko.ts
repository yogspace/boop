import type { Shape } from "../flat";
import { template } from "../template";

/** Kritzel-Omen (features/ko). */

const de = {
  ko: {
    howTitle: "So geht's",
    how: [
      "Du bekommst ein Wort und eine Karte voller Linien. Zeichne dein Wort – aber nur auf den Linien.",
      "Dann liegen alle Wörter offen da, gemischt mit genauso vielen, die niemand gezeichnet hat.",
      "Reihum streicht jede:r ein Wort, das nicht im Spiel ist. Streicht ihr ein gezeichnetes, ist das ein Fehler für alle.",
    ],
    clockHint:
      "Zum Zeichnen habt ihr drei Minuten. Wer in einer Runde gar nichts macht, ist raus – kann mit dem Code aber wieder dazukommen. Braucht ihr eine Pause? Die gibt's nach jeder Runde, der Host drückt den Knopf.",
    rounds: "Runden",
    fewer: "Eine Runde weniger",
    more: "Eine Runde mehr",
    start: "Los geht's",
    waitHost: template(
      "{name} startet das Spiel.",
      (say) => (name: string) => say({ name })
    ),
    needTwo: "Noch mindestens eine Person, dann kann's losgehen.",
    yourCard: "Deine Karte",
    cardHint:
      "Sie bleibt von Runde zu Runde deine. Tauschen kannst du sie nur, solange keine Runde läuft.",
    density: "Schwierigkeit",
    levels: ["leicht", "mittel", "schwer"],
    levelHints: ["viele Linien", "", "wenige Linien"],
    swap: "Karte tauschen",
    nextCard: "Für die nächste Runde",
    readyTitle: "Gleich geht's los!",
    seconds: template(
      { one: "1 Sekunde", many: "{n} Sekunden" },
      (say) => (n: number) => (n === 1 ? say.one() : say.many({ n }))
    ),
    stop: "Moment, noch nicht",
    round: template(
      "Runde {n} von {all}",
      (say) => (n: number, all: number) => say({ n, all })
    ),
    pause: "Pause",
    pauseAfter: "Pause nach dieser Runde",
    pauseNot: "Doch keine Pause",
    pauseSoon: "Danach ist Pause.",
    paused: "Pause!",
    resume: "Weiter geht's",
    asleep: template(
      {
        one: "{names} hat nichts gemacht und ist raus.",
        many: "{names} haben nichts gemacht und sind raus.",
      },
      (say) => (names: string, n: number) =>
        (n === 1 ? say.one : say.many)({ names })
    ),
    tooFew: "Zu wenige spielen noch mit – die Runde ist beendet.",
    chance: "vom Omen",
    draw: "Zeichne",
    pen: "Stift",
    eraser: "Radierer",
    undo: "Zurück",
    clear: "Alles weg",
    zoomOut: "Ganze Karte",
    padLabel: "Zeichenfläche: Fahr mit dem Stift die Linien nach.",
    done: "Fertig!",
    undone: "Doch noch weiterzeichnen",
    waiting: "Die anderen kritzeln noch …",
    late: "Die Runde läuft schon – in der nächsten bist du dabei.",
    go: "Ohne die anderen weiter",
    guessTitle: "Was ist nicht im Spiel?",
    yourTurn: "Du bist dran: Streich ein Wort, das niemand gezeichnet hat.",
    theirTurn: template(
      "{name} ist dran.",
      (say) => (name: string) => say({ name })
    ),
    openTurn: template(
      "{name} ist gerade weg – wer mag, streicht.",
      (say) => (name: string) => say({ name })
    ),
    strike: template(
      "„{word}“ streichen",
      (say) => (word: string) => say({ word })
    ),
    yours: "deins",
    revealTitle: template(
      {
        none: "Kein einziger Fehler!",
        one: "Ein Fehler",
        many: "{n} Fehler",
      },
      (say) => (n: number) =>
        n === 0 ? say.none() : n === 1 ? say.one() : say.many({ n })
    ),
    nobody: "niemand",
    wrong: "Falsch gestrichen",
    right: "Richtig gestrichen",
    missed: "Übersehen",
    next: "Nächste Runde",
    finish: "Zum Ergebnis",
    waitNext: template(
      "{name} macht gleich weiter.",
      (say) => (name: string) => say({ name })
    ),
    won: "Gewonnen!",
    lost: "Knapp daneben!",
    result: template(
      {
        won: "{n} Fehler in {rounds} Runden – erlaubt waren höchstens {most}.",
        lost: "{n} Fehler in {rounds} Runden – höchstens {most} hätten es sein dürfen.",
      },
      (say) => (won: boolean, n: number, rounds: number, most: number) =>
        (won ? say.won : say.lost)({ n, rounds, most })
    ),
    suggestTitle: "Welches Wort fehlt noch?",
    suggestText:
      "Jede:r darf eins vorschlagen, dann stimmt ihr ab. Das Gewinnerwort kommt vielleicht ins Spiel.",
    suggestPlaceholder: "z. B. Schnabeltier",
    suggest: "Vorschlagen",
    pass: "Mir fällt nichts ein",
    suggested: "Notiert! Die anderen grübeln noch.",
    count: template(
      "{n} von {all}",
      (say) => (n: number, all: number) => say({ n, all })
    ),
    skip: "Nicht länger warten",
    voteTitle: "Welches soll ins Spiel?",
    voteText: "Eine Stimme für jede:n – du kannst sie noch ändern.",
    winner: "Euer Wort",
    votes: template(
      { one: "1 Stimme", many: "{n} Stimmen" },
      (say) => (n: number) => (n === 1 ? say.one() : say.many({ n }))
    ),
    outcome: {
      sent: "Es ist eingereicht. Wenn es passt, kommt es bald ins Spiel.",
      known: "Das kennen wir schon – guter Geschmack!",
      failed: "Einreichen ging gerade leider nicht.",
    },
    noWinner: "Diesmal kein neues Wort. Auch gut!",
    again: "Noch mal spielen",
  },
};

const en: Shape<typeof de> = {
  ko: {
    howTitle: "How it works",
    how: [
      "You get a word and a card full of lines. Draw your word – but only along the lines.",
      "Then all the words lie open, mixed with just as many that nobody drew.",
      "In turn, everyone strikes a word that isn't in the game. Strike one that was drawn, and it's a mistake for all of you.",
    ],
    clockHint:
      "You have three minutes to draw. Whoever does nothing at all in a round is out – but can come back with the code. Need a break? There's one after every round, the host has the button.",
    rounds: "Rounds",
    fewer: "One round less",
    more: "One round more",
    start: "Let's go",
    waitHost: "{name} starts the game.",
    needTwo: "At least one more person, then you can start.",
    yourCard: "Your card",
    cardHint:
      "It stays yours from round to round. You can only swap it while no round is on.",
    density: "Difficulty",
    levels: ["easy", "medium", "hard"],
    levelHints: ["many lines", "", "few lines"],
    swap: "Swap card",
    nextCard: "For the next round",
    readyTitle: "Here we go!",
    seconds: { one: "1 second", many: "{n} seconds" },
    stop: "Hold on, not yet",
    round: "Round {n} of {all}",
    pause: "Break",
    pauseAfter: "Break after this round",
    pauseNot: "No break after all",
    pauseSoon: "Then there's a break.",
    paused: "Break!",
    resume: "Carry on",
    asleep: {
      one: "{names} did nothing and is out.",
      many: "{names} did nothing and are out.",
    },
    tooFew: "Too few are still playing – the round is over.",
    chance: "by the omen",
    draw: "Draw",
    pen: "Pen",
    eraser: "Eraser",
    undo: "Undo",
    clear: "Clear",
    zoomOut: "Whole card",
    padLabel: "Drawing area: trace the lines with your pen.",
    done: "Done!",
    undone: "Keep drawing after all",
    waiting: "The others are still scribbling …",
    late: "This round is under way – you're in from the next one.",
    go: "Go on without the others",
    guessTitle: "What isn't in the game?",
    yourTurn: "Your turn: strike a word that nobody drew.",
    theirTurn: "It's {name}'s turn.",
    openTurn: "{name} is away – anyone may strike.",
    strike: "Strike “{word}”",
    yours: "yours",
    revealTitle: {
      none: "Not a single mistake!",
      one: "One mistake",
      many: "{n} mistakes",
    },
    nobody: "nobody",
    wrong: "Wrongly struck",
    right: "Rightly struck",
    missed: "Missed",
    next: "Next round",
    finish: "See the result",
    waitNext: "{name} will go on in a moment.",
    won: "You won!",
    lost: "So close!",
    result: {
      won: "{n} mistakes in {rounds} rounds – {most} at most were allowed.",
      lost: "{n} mistakes in {rounds} rounds – it should have been {most} at most.",
    },
    suggestTitle: "Which word is missing?",
    suggestText:
      "Everyone may suggest one, then you vote. The winner may make it into the game.",
    suggestPlaceholder: "e.g. platypus",
    suggest: "Suggest",
    pass: "Nothing comes to mind",
    suggested: "Noted! The others are still pondering.",
    count: "{n} of {all}",
    skip: "Don't wait any longer",
    voteTitle: "Which one should get in?",
    voteText: "One vote each – you can still change yours.",
    winner: "Your word",
    votes: { one: "1 vote", many: "{n} votes" },
    outcome: {
      sent: "It's handed in. If it fits, it'll be in the game soon.",
      known: "We know that one already – good taste!",
      failed: "Sorry, handing it in didn't work just now.",
    },
    noWinner: "No new word this time. That's fine, too!",
    again: "Play again",
  },
};

export const koTexts = { de, en };
