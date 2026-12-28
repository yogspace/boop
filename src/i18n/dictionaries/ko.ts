import type { Shape } from "../flat";
import { template } from "../template";

/** Kritzel-Omen (features/ko). */

const de = {
  ko: {
    howTitle: "So geht's",
    how: [
      "Du bekommst ein Wort und eine Karte mit vielen Linien. Zeichne dein Wort, aber nur auf den Linien.",
      "Danach seht ihr alle Zeichnungen und eine Liste mit Wörtern. Die Hälfte davon hat niemand gezeichnet.",
      "Reihum streicht ihr je ein Wort, das niemand gezeichnet hat. Trefft ihr ein gezeichnetes, ist das ein Fehler fürs ganze Team.",
    ],
    clockHint:
      "Wer eine ganze Runde nichts macht, fliegt raus und kann mit dem Code wieder beitreten. Nach jeder Runde kann der Host eine Pause machen.",
    settings: "Das Spiel",
    playground: "Zum Aufwärmen. Hier seht ihr euch gegenseitig live.",
    rounds: "Runden",
    drawTime: "Zeit zum Zeichnen",
    minutes: template("{time} min", (say) => (time: string) => say({ time })),
    words: "Wörter",
    difficulties: { normal: "normal", hard: "schwierig" },
    hardWords: "Schwierige Wörter",
    fewer: "Eine Runde weniger",
    more: "Eine Runde mehr",
    start: "Los geht's",
    waitHost: template(
      "{name} stellt das Spiel ein und startet es.",
      (say) => (name: string) => say({ name })
    ),
    needTwo: "Ihr müsst mindestens zu zweit sein.",
    yourCard: "Deine Karte",
    cardHint:
      "Du behältst sie in jeder Runde. Tauschen geht nur zwischen den Runden.",
    density: "Linien auf der Karte",
    levels: ["leicht", "mittel", "schwer"],
    levelHints: ["viele", "", "wenige"],
    swap: "Karte tauschen",
    nextCard: "Für die nächste Runde",
    readyTitle: "Gleich geht's los!",
    seconds: template(
      { one: "1 Sekunde", many: "{n} Sekunden" },
      (say) => (n: number) => (n === 1 ? say.one() : say.many({ n }))
    ),
    stop: "Abbrechen",
    round: template(
      "Runde {n} von {all}",
      (say) => (n: number, all: number) => say({ n, all })
    ),
    pause: "Pause",
    pauseAfter: "Pause nach dieser Runde",
    pauseNot: "Doch keine Pause",
    pauseSoon: "Nach dieser Runde ist Pause.",
    paused: "Pause",
    resume: "Weiter",
    asleep: template(
      {
        one: "{names} hat nichts gemacht und ist raus.",
        many: "{names} haben nichts gemacht und sind raus.",
      },
      (say) => (names: string, n: number) =>
        (n === 1 ? say.one : say.many)({ names })
    ),
    notes: {
      fewPlayers: "Es sind zu wenige Spieler übrig. Die Runde ist beendet.",
      fewDrawings:
        "Es gab weniger als zwei Zeichnungen. Die Runde wird wiederholt.",
    },
    repeatTitle: "Runde wiederholen",
    chance: "Zeit abgelaufen",
    draw: "Zeichne",
    pen: "Stift",
    eraser: "Radierer",
    undo: "Zurück",
    clear: "Alles löschen",
    zoomIn: "Näher ran",
    zoomOut: "Weiter weg",
    wholeCard: "Ganze Karte zeigen",
    move: "Verschieben",
    padLabel: "Zeichenfläche. Fahr mit dem Stift die Linien nach.",
    done: "Fertig",
    undone: "Weiterzeichnen",
    waiting: "Die anderen zeichnen noch.",
    late: "Diese Runde läuft schon. Ab der nächsten spielst du mit.",
    go: "Ohne die anderen weiter",
    guessTitle: "Was hat niemand gezeichnet?",
    youAreOn: "Du bist dran",
    yourTurn: "Streich ein Wort, das niemand gezeichnet hat.",
    waitTurn: "Du wartest gerade. Ihr könnt euch schon beraten.",
    order: "Reihenfolge",
    theirTurn: template(
      "{name} ist dran",
      (say) => (name: string) => say({ name })
    ),
    openTurn: template(
      "{name} ist gerade weg. Alle anderen dürfen streichen.",
      (say) => (name: string) => say({ name })
    ),
    strike: template(
      "„{word}“ streichen",
      (say) => (word: string) => say({ word })
    ),
    yours: "deins",
    revealTitle: template(
      {
        none: "Kein Fehler!",
        one: "Ein Fehler",
        many: "{n} Fehler",
      },
      (say) => (n: number) =>
        n === 0 ? say.none() : n === 1 ? say.one() : say.many({ n })
    ),
    struckBy: template(
      "Gestrichen von {name}",
      (say) => (name: string) => say({ name })
    ),
    drawnBy: template(
      "gezeichnet von {name}",
      (say) => (name: string) => say({ name })
    ),
    notDrawn: "nicht gezeichnet",
    wrong: "falsch gestrichen",
    right: "richtig gestrichen",
    missed: "übersehen",
    nextIn: "Nächste Runde in",
    next: "Nächste Runde starten",
    finish: "Zum Ergebnis",
    waitNext: template(
      "Ihr wartet auf {name}.",
      (say) => (name: string) => say({ name })
    ),
    won: "Gewonnen!",
    lost: "Verloren!",
    result: template(
      {
        won: "{n} Fehler in {rounds} Runden. Erlaubt waren {most}.",
        lost: "{n} Fehler in {rounds} Runden. Erlaubt waren nur {most}.",
      },
      (say) => (won: boolean, n: number, rounds: number, most: number) =>
        (won ? say.won : say.lost)({ n, rounds, most })
    ),
    suggestTitle: "Welches Wort fehlt im Spiel?",
    suggestText: "Schlagt neue Wörter vor. Danach stimmt ihr ab.",
    suggestPlaceholder: "z. B. Schnabeltier",
    suggest: "Vorschlagen",
    pass: "Kein Vorschlag",
    suggested: "Danke! Die anderen überlegen noch.",
    count: template(
      "{n} von {all}",
      (say) => (n: number, all: number) => say({ n, all })
    ),
    skip: "Nicht länger warten",
    voteTitle: "Welches Wort soll ins Spiel?",
    voteText: "Du hast eine Stimme und kannst sie noch ändern.",
    winner: "Euer Wort",
    votes: template(
      { one: "1 Stimme", many: "{n} Stimmen" },
      (say) => (n: number) => (n === 1 ? say.one() : say.many({ n }))
    ),
    outcome: {
      sent: "Das Wort ist eingereicht. Wenn es passt, kommt es ins Spiel.",
      known: "Dieses Wort gibt es schon im Spiel.",
      before: "Dieses Wort wurde schon einmal vorgeschlagen.",
      failed: "Das Wort konnte leider nicht eingereicht werden.",
    },
    noWinner: "Diesmal gibt es kein neues Wort.",
    again: "Neues Spiel",
    againHint:
      "Mit denselben Leuten. Runden, Zeit und Wörter kannst du neu einstellen.",
    waitAgain: template(
      "Nur {name} kann ein neues Spiel starten. Du kannst warten oder das Team verlassen.",
      (say) => (name: string) => say({ name })
    ),
    gallery: "Alle Zeichnungen",
  },
};

const en: Shape<typeof de> = {
  ko: {
    howTitle: "How it works",
    how: [
      "You get a word and a card with lots of lines. Draw your word, but only along the lines.",
      "Then you all see the drawings and a list of words. Nobody drew half of them.",
      "Take turns striking a word that nobody drew. If you hit one that was drawn, the whole team gets a mistake.",
    ],
    clockHint:
      "Anyone who does nothing for a whole round is out and can join again with the code. The host can take a break after every round.",
    settings: "The game",
    playground: "Warm up here. You can see each other live.",
    rounds: "Rounds",
    drawTime: "Time to draw",
    minutes: "{time} min",
    words: "Words",
    difficulties: { normal: "normal", hard: "hard" },
    hardWords: "Hard words",
    fewer: "One round less",
    more: "One round more",
    start: "Start",
    waitHost: "{name} sets up the game and starts it.",
    needTwo: "You need at least two players.",
    yourCard: "Your card",
    cardHint: "You keep it every round. You can only swap it between rounds.",
    density: "Lines on the card",
    levels: ["easy", "medium", "hard"],
    levelHints: ["many", "", "few"],
    swap: "Swap card",
    nextCard: "For the next round",
    readyTitle: "Get ready!",
    seconds: { one: "1 second", many: "{n} seconds" },
    stop: "Cancel",
    round: "Round {n} of {all}",
    pause: "Break",
    pauseAfter: "Break after this round",
    pauseNot: "No break after all",
    pauseSoon: "There's a break after this round.",
    paused: "Break",
    resume: "Continue",
    asleep: {
      one: "{names} did nothing and is out.",
      many: "{names} did nothing and are out.",
    },
    notes: {
      fewPlayers: "There are too few players left. The round is over.",
      fewDrawings:
        "There were fewer than two drawings. The round starts again.",
    },
    repeatTitle: "Repeat the round",
    chance: "time ran out",
    draw: "Draw",
    pen: "Pen",
    eraser: "Eraser",
    undo: "Undo",
    clear: "Clear all",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    wholeCard: "Show the whole card",
    move: "Move",
    padLabel: "Drawing area. Trace the lines with your pen.",
    done: "Done",
    undone: "Keep drawing",
    waiting: "The others are still drawing.",
    late: "This round has already started. You'll play from the next one.",
    go: "Continue without the others",
    guessTitle: "What did nobody draw?",
    youAreOn: "It's your turn",
    yourTurn: "Strike a word that nobody drew.",
    waitTurn: "You're waiting. You can already talk it over.",
    order: "Order",
    theirTurn: "It's {name}'s turn",
    openTurn: "{name} is away. Everyone else can strike a word.",
    strike: "Strike “{word}”",
    yours: "yours",
    revealTitle: {
      none: "No mistakes!",
      one: "One mistake",
      many: "{n} mistakes",
    },
    struckBy: "Struck by {name}",
    drawnBy: "drawn by {name}",
    notDrawn: "not drawn",
    wrong: "wrongly struck",
    right: "correctly struck",
    missed: "missed",
    nextIn: "Next round in",
    next: "Start next round",
    finish: "See the result",
    waitNext: "Waiting for {name}.",
    won: "You won!",
    lost: "You lost!",
    result: {
      won: "{n} mistakes in {rounds} rounds. {most} were allowed.",
      lost: "{n} mistakes in {rounds} rounds. Only {most} were allowed.",
    },
    suggestTitle: "Which word is missing from the game?",
    suggestText: "Suggest new words. Then you all vote.",
    suggestPlaceholder: "e.g. platypus",
    suggest: "Suggest",
    pass: "No suggestion",
    suggested: "Thanks! The others are still thinking.",
    count: "{n} of {all}",
    skip: "Stop waiting",
    voteTitle: "Which word should be in the game?",
    voteText: "You have one vote and can still change it.",
    winner: "Your word",
    votes: { one: "1 vote", many: "{n} votes" },
    outcome: {
      sent: "The word has been sent in. If it fits, it will be added to the game.",
      known: "This word is already in the game.",
      before: "This word has been suggested before.",
      failed: "Sorry, the word couldn't be sent in.",
    },
    noWinner: "No new word this time.",
    again: "New game",
    againHint:
      "With the same people. You can set the rounds, the time and the words again.",
    waitAgain:
      "Only {name} can start a new game. You can wait or leave the team.",
    gallery: "All drawings",
  },
};

export const koTexts = { de, en };
