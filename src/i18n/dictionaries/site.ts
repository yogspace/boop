import type { Shape } from "../flat";
import { template } from "../template";

/**
 * The site's own texts: the pages' titles and descriptions for search and
 * sharing, the navigation, the hub, the games' names.
 */

const de = {
  meta: {
    title: "Boop: kleine Spiele für Freunde und Familie",
    short: "Boop",
    description:
      "Kleine Spiele für Freunde und Familie, direkt im Browser. Team erstellen, Code verschicken, losspielen. Ohne Konto und ohne Installation.",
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
    home: "Boop Startseite",
  },
  hub: {
    title: ["Spielt doch mal wieder ", "zusammen", "."],
    lead: "Kleine Spiele direkt im Browser. Erstell ein Team, verschick den Code und spielt los. Ein Konto braucht ihr nicht.",
    joinTitle: "Du hast einen Code?",
    join: "Mitspielen",
    games: "Die Spiele",
    open: "Spielen",
    soon: "Weitere Spiele folgen.",
  },
  games: {
    ko: {
      name: "Kritzel-Omen",
      tagline: "Das Zeichenspiel für alle, die nicht zeichnen können",
      description:
        "Zeichnet Wörter auf einem Gewirr aus Linien und findet zusammen heraus, welche Wörter niemand gezeichnet hat. Kostenlos, im Browser, ohne Konto.",
      players: template(
        "{min} bis {max} Leute",
        (say) => (min: number, max: number) => say({ min, max })
      ),
      kind: "Alle zusammen",
    },
  },
};

const en: Shape<typeof de> = {
  meta: {
    title: "Boop: little games for friends and family",
    short: "Boop",
    description:
      "Little games for friends and family, right in the browser. Create a team, send the code and play. No account, nothing to install.",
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
    home: "Boop home",
  },
  hub: {
    title: ["Time to play ", "together", " again."],
    lead: "Little games right in the browser. Create a team, send the code and play. You don't need an account.",
    joinTitle: "Do you have a code?",
    join: "Join in",
    games: "The games",
    open: "Play",
    soon: "More games are coming.",
  },
  games: {
    ko: {
      name: "Kritzel-Omen",
      tagline: "The drawing game for everyone who can't draw",
      description:
        "Draw words on a tangle of lines and work out together which words nobody drew. Free, in the browser, no account.",
      players: "{min} to {max} people",
      kind: "All together",
    },
  },
};

export const siteTexts = { de, en };
