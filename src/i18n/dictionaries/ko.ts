import type { Shape } from "../flat";
import { template } from "../template";

/** Kritzel-Omen (features/ko). */

const de = {
  ko: {
    howTitle: "So geht's",
    how: [
      "Zeichne dein Wort, aber nur auf den Linien deiner Karte.",
      "Danach liegen alle Wörter offen. Die Hälfte hat niemand gezeichnet.",
      "Streicht reihum genau diese Wörter.",
    ],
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
      "{name} startet das Spiel.",
      (say) => (name: string) => say({ name })
    ),
    needTwo: "Ihr müsst mindestens zu zweit sein.",
    yourCard: "Deine Karte",
    density: "Linien auf der Karte",
    levels: ["leicht", "mittel", "schwer"],
    levelHints: ["viele", "", "wenige"],
    swap: "Karte tauschen",
    nextCard: "Für die nächste Runde",
    adjust: "Anpassen",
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
    turnLeft: "Karte nach links drehen",
    turnRight: "Karte nach rechts drehen",
    upright: "Karte gerade hinlegen",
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
    wrong: "falsch gestrichen",
    right: "richtig gestrichen",
    missed: "übersehen",
    nextIn: "Nächste Runde in",
    next: "Nächste Runde",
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
    suggestPlaceholder: "z. B. Schnabeltier",
    suggest: "Vorschlagen",
    ideaBy: template(
      "Vorschlag von {name}",
      (say) => (name: string) => say({ name })
    ),
    voteText: "Stimmt ab.",
    voteEnds: "Die Abstimmung endet in",
    winner: template(
      {
        one: "Euer Wort mit 1 Stimme",
        many: "Euer Wort mit {n} Stimmen",
      },
      (say) => (n: number) => (n === 1 ? say.one() : say.many({ n }))
    ),
    votes: template(
      { one: "1 Stimme", many: "{n} Stimmen" },
      (say) => (n: number) => (n === 1 ? say.one() : say.many({ n }))
    ),
    outcome: {
      sent: "Das Wort ist eingereicht.",
      known: "Das Wort gibt es schon.",
      before: "Das Wort wurde schon einmal vorgeschlagen.",
      failed: "Das Wort konnte nicht eingereicht werden.",
    },
    again: "Neues Spiel",
    waitAgain: template(
      "Nur {name} kann neu starten.",
      (say) => (name: string) => say({ name })
    ),
    gallery: "Alle Zeichnungen",
    trophies: "Trophäen",
    trophy: {
      hard: "Schwerste Karten",
      quick: "Schnellste Hand",
      right: "Bester Riecher",
      busy: "Fleißigster Stift",
      riddle: "Größtes Rätsel",
    },
    trophyFor: {
      hard: template(
        { one: "1 Runde schwer", many: "{n} Runden schwer" },
        (say) => (n: number) => (n === 1 ? say.one() : say.many({ n }))
      ),
      quick: template("{n} s im Schnitt", (say) => (n: number) => say({ n })),
      right: template(
        { one: "1 Wort richtig", many: "{n} Wörter richtig" },
        (say) => (n: number) => (n === 1 ? say.one() : say.many({ n }))
      ),
      busy: template("Am meisten gemalt", (say) => (_n: number) => say()),
      riddle: template(
        { one: "1 Bild nicht erkannt", many: "{n} Bilder nicht erkannt" },
        (say) => (n: number) => (n === 1 ? say.one() : say.many({ n }))
      ),
    },
  },
};

const en: Shape<typeof de> = {
  ko: {
    howTitle: "How it works",
    how: [
      "Draw your word, but only along the lines on your card.",
      "Then all the words are on the table. Nobody drew half of them.",
      "Take turns striking exactly those words.",
    ],
    rounds: "Rounds",
    drawTime: "Time to draw",
    minutes: "{time} min",
    words: "Words",
    difficulties: { normal: "normal", hard: "hard" },
    hardWords: "Hard words",
    fewer: "One round less",
    more: "One round more",
    start: "Start",
    waitHost: "{name} starts the game.",
    needTwo: "You need at least two players.",
    yourCard: "Your card",
    density: "Lines on the card",
    levels: ["easy", "medium", "hard"],
    levelHints: ["many", "", "few"],
    swap: "Swap card",
    nextCard: "For the next round",
    adjust: "Adjust",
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
    turnLeft: "Turn the card left",
    turnRight: "Turn the card right",
    upright: "Put the card straight",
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
    wrong: "wrongly struck",
    right: "correctly struck",
    missed: "missed",
    nextIn: "Next round in",
    next: "Next round",
    finish: "See the result",
    waitNext: "Waiting for {name}.",
    won: "You won!",
    lost: "You lost!",
    result: {
      won: "{n} mistakes in {rounds} rounds. {most} were allowed.",
      lost: "{n} mistakes in {rounds} rounds. Only {most} were allowed.",
    },
    suggestTitle: "Which word is missing from the game?",
    suggestPlaceholder: "e.g. platypus",
    suggest: "Suggest",
    ideaBy: "Suggested by {name}",
    voteText: "Cast your votes.",
    voteEnds: "The vote ends in",
    winner: {
      one: "Your word with 1 vote",
      many: "Your word with {n} votes",
    },
    votes: { one: "1 vote", many: "{n} votes" },
    outcome: {
      sent: "The word has been sent in.",
      known: "This word is already in the game.",
      before: "This word has been suggested before.",
      failed: "The word couldn't be sent in.",
    },
    again: "New game",
    waitAgain: "Only {name} can start again.",
    gallery: "All drawings",
    trophies: "Trophies",
    trophy: {
      hard: "Hardest cards",
      quick: "Quickest hand",
      right: "Best hunch",
      busy: "Busiest pen",
      riddle: "Biggest riddle",
    },
    trophyFor: {
      hard: { one: "1 hard round", many: "{n} hard rounds" },
      quick: "{n} s on average",
      right: { one: "1 word right", many: "{n} words right" },
      busy: "Painted the most",
      riddle: { one: "Missed once", many: "Missed {n} times" },
    },
  },
};

export const koTexts = { de, en };
