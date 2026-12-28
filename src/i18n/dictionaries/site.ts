import type { Shape } from "../flat";
import { template } from "../template";

/**
 * The site's own texts: the pages' titles and descriptions for search and
 * sharing, the navigation, the hub, the games' names.
 */

const de = {
  meta: {
    title: "Boop – kleine Spiele für euch zusammen",
    short: "Boop",
    description:
      "Kleine Spiele für Freund:innen und Familie, direkt im Browser: Team eröffnen, Code verschicken, losspielen. Ohne Konto, ohne Installation.",
    keywords: [
      "Online-Spiele",
      "Spiele mit Freunden",
      "Partyspiel",
      "Zeichenspiel",
      "Browserspiel",
      "ohne Anmeldung",
      "kooperativ",
    ],
  },
  nav: {
    legal: "Impressum & Datenschutz",
    home: "Boop – Startseite",
  },
  hub: {
    title: ["Spielt doch mal wieder ", "zusammen", "."],
    lead: "Kleine Spiele für euch, direkt im Browser. Ein Team eröffnen, den Code verschicken, losspielen – ohne Konto.",
    joinTitle: "Schon einen Code?",
    join: "Mitspielen",
    games: "Die Spiele",
    open: "Spielen",
    soon: "Das nächste Spiel wird noch gekritzelt …",
  },
  games: {
    ko: {
      name: "Kritzel-Omen",
      tagline: "Das Zeichenspiel für alle, die nicht zeichnen können",
      description:
        "Findet eure Wörter in einem Gewirr aus Linien – und ahnt gemeinsam, welche gar nicht im Spiel sind. Kostenlos, im Browser, ohne Konto.",
      players: template(
        "{min}–{max} Leute",
        (say) => (min: number, max: number) => say({ min, max })
      ),
      kind: "Alle zusammen",
    },
  },
};

const en: Shape<typeof de> = {
  meta: {
    title: "Boop – little games to play together",
    short: "Boop",
    description:
      "Little games for friends and family, right in the browser: open a team, send the code, play. No account, nothing to install.",
    keywords: [
      "online games",
      "games with friends",
      "party game",
      "drawing game",
      "browser game",
      "no sign-up",
      "cooperative",
    ],
  },
  nav: {
    legal: "Imprint & privacy",
    home: "Boop – home",
  },
  hub: {
    title: ["Time to play ", "together", " again."],
    lead: "Little games for you and your people, right in the browser. Open a team, send the code, play – no account.",
    joinTitle: "Got a code?",
    join: "Join in",
    games: "The games",
    open: "Play",
    soon: "The next game is still being scribbled …",
  },
  games: {
    ko: {
      name: "Kritzel-Omen",
      tagline: "The drawing game for everyone who can't draw",
      description:
        "Find your words in a tangle of lines – and sense together which ones aren't in the game at all. Free, in the browser, no account.",
      players: "{min}–{max} people",
      kind: "All together",
    },
  },
};

export const siteTexts = { de, en };
