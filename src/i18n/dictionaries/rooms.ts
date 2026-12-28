import type { Shape } from "../flat";
import { template } from "../template";

/** Teams and their codes (features/rooms) – the same in every game. */

const de = {
  rooms: {
    name: "Dein Name",
    namePlaceholder: "Wie heißt du?",
    code: "Teamcode",
    copyCode: "Teamcode kopieren",
    codeCopied: "Kopiert",
    join: "Beitreten",
    or: "oder",
    create: "Neues Team erstellen",
    doorTitle: template(
      "Team {code}",
      (say) => (code: string) => say({ code })
    ),
    doorText: "Gib deinen Namen ein, dann bist du dabei.",
    loading: "Lädt …",
    reconnecting: "Die Verbindung ist weg. Boop versucht es weiter.",
    share: "Einladen",
    copied: "Link kopiert",
    shareText: template(
      "Spiel mit bei {game}! Teamcode: {code}",
      (say) => (game: string, code: string) => say({ game, code })
    ),
    team: "Team",
    leave: "Verlassen",
    leaveSure: "Willst du das Team wirklich verlassen?",
    host: "Host",
    you: "du",
    looksTitle: "Das bist du",
    avatar: "Dein Avatar",
    color: "Deine Farbe zum Zeichnen",
    colorOf: template("Farbe {n}", (say) => (n: number) => say({ n })),
    colorTaken: "schon vergeben",
    away: "gerade weg",
    remove: template(
      "{name} entfernen",
      (say) => (name: string) => say({ name })
    ),
    removeSure: template(
      "{name} aus dem Team entfernen?",
      (say) => (name: string) => say({ name })
    ),
    startOver: "Zurück zum Start",
    comeBack: "Wieder beitreten",
    errors: {
      gone: "Dieses Team gibt es nicht oder nicht mehr.",
      out: "Du bist nicht mehr in diesem Team.",
      asleep:
        "Du hast eine ganze Runde nichts gemacht und bist deshalb raus. Du kannst wieder beitreten.",
      full: "Das Team ist schon voll.",
      name: "Bitte gib deinen Namen ein.",
      code: "Ein Teamcode hat fünf Buchstaben.",
      busy: "Gerade sind zu viele Teams offen. Versuch es gleich noch einmal.",
      tooMany: "Das war zu schnell. Versuch es gleich noch einmal.",
      host: "Das kann nur der Host.",
      color: "Die Farbe hat schon jemand.",
      late: "Dafür ist es gerade zu spät.",
      failed: "Das hat nicht geklappt. Versuch es noch einmal.",
      unknown: "Das hat nicht geklappt. Lade die Seite neu.",
      fewPlayers: "Ihr müsst mindestens zu zweit sein.",
      fewDrawings: "Es braucht mindestens zwei Zeichnungen.",
      empty: "Du hast noch nichts gezeichnet.",
      notYou: "Du bist gerade nicht dran.",
      ownWord: "Das ist dein eigenes Wort.",
      badWord: "Bitte nur Buchstaben, 2 bis 24 Zeichen.",
      knownWord: "Das Wort gibt es schon.",
    },
  },
};

const en: Shape<typeof de> = {
  rooms: {
    name: "Your name",
    namePlaceholder: "What's your name?",
    code: "Team code",
    copyCode: "Copy the team code",
    codeCopied: "Copied",
    join: "Join",
    or: "or",
    create: "Create a new team",
    doorTitle: "Team {code}",
    doorText: "Enter your name and you're in.",
    loading: "Loading …",
    reconnecting: "The connection was lost. Boop keeps trying.",
    share: "Invite",
    copied: "Link copied",
    shareText: "Come play {game}! Team code: {code}",
    team: "Team",
    leave: "Leave",
    leaveSure: "Do you really want to leave the team?",
    host: "Host",
    you: "you",
    looksTitle: "This is you",
    avatar: "Your avatar",
    color: "Your drawing color",
    colorOf: "Color {n}",
    colorTaken: "taken",
    away: "away",
    remove: "Remove {name}",
    removeSure: "Remove {name} from the team?",
    startOver: "Back to the start",
    comeBack: "Join again",
    errors: {
      gone: "This team doesn't exist, or no longer does.",
      out: "You're no longer in this team.",
      asleep:
        "You did nothing for a whole round, so you're out. You can join again.",
      full: "The team is already full.",
      name: "Please enter your name.",
      code: "A team code has five letters.",
      busy: "Too many teams are open right now. Try again in a moment.",
      tooMany: "That was too fast. Try again in a moment.",
      host: "Only the host can do that.",
      color: "Somebody already has that color.",
      late: "It's too late for that right now.",
      failed: "That didn't work. Please try again.",
      unknown: "That didn't work. Please reload the page.",
      fewPlayers: "You need at least two players.",
      fewDrawings: "It takes at least two drawings.",
      empty: "You haven't drawn anything yet.",
      notYou: "It's not your turn.",
      ownWord: "That's your own word.",
      badWord: "Letters only please, 2 to 24 characters.",
      knownWord: "We already have that word.",
    },
  },
};

export const roomTexts = { de, en };
