import type { SiteLinks } from "@/features/site/defaults";
import type { Locale } from "@/i18n/config";

/**
 * The imprint and privacy policy as the code writes them, as Lexical JSON –
 * what the Seeds page fills the “Imprint & privacy” global with (seed.ts),
 * and what the page shows while a language has no text (get-legal.ts).
 *
 * Written with a few small helpers instead of raw JSON: the nodes are the
 * ones the admin's editor writes itself (global.ts). Address, contact form
 * and the link to mxwr.de are blocks – address and link come from the
 * “Site” global.
 */

/**
 * When these texts were last changed – the “Last updated” date while the
 * page shows them straight from the code.
 */
export const LEGAL_SEED_DATE = "2026-12-28";

type Node = Record<string, unknown>;

const text = (value: string): Node => ({
  type: "text",
  text: value,
  format: 0,
  style: "",
  mode: "normal",
  detail: 0,
  version: 1,
});

const element = (type: string, children: Node[], extra: Node = {}): Node => ({
  type,
  children,
  direction: "ltr",
  format: "",
  indent: 0,
  version: 1,
  ...extra,
});

const h2 = (value: string) => element("heading", [text(value)], { tag: "h2" });
const h3 = (value: string) => element("heading", [text(value)], { tag: "h3" });

/** A paragraph; strings are text, nodes (an inline block) go in as they are. */
const p = (...parts: (string | Node)[]) =>
  element(
    "paragraph",
    parts.map((part) => (typeof part === "string" ? text(part) : part)),
    { textFormat: 0, textStyle: "" }
  );

let counter = 0;
/** Block ids as Payload makes them – 24 hex digits, unique within a seed. */
const id = () => (counter++).toString(16).padStart(24, "0");

const block = (blockType: string): Node => ({
  type: "block",
  format: "",
  version: 2,
  fields: { id: id(), blockName: "", blockType },
});

const inlineBlock = (blockType: string, fields: Node = {}): Node => ({
  type: "inlineBlock",
  version: 1,
  fields: { id: id(), blockName: "", blockType, ...fields },
});

const address = () => block("address");
const contactForm = () => block("contactForm");
const updated = () => inlineBlock("updated");
const siteLink = (link: keyof SiteLinks, label: string) =>
  inlineBlock("siteLink", { link, label });

const root = (children: Node[]) => ({
  root: element("root", children),
});

const german = () =>
  root([
    h2("Impressum"),
    h3("Angaben gemäß § 5 DDG"),
    address(),
    h3("Kontakt"),
    contactForm(),
    h3("Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV"),
    address(),

    h2("Datenschutz"),
    p(
      "Boop ist eine kleine Sammlung von Spielen, die ihr zusammen im Browser spielt. Ein Konto braucht ihr nicht. Hier steht, welche Daten dabei anfallen, wofür ich sie brauche, wie lange ich sie behalte und was du tun kannst."
    ),
    h3("Verantwortlicher"),
    p("Verantwortlich für die Verarbeitung deiner Daten ist:"),
    address(),
    p(
      "Du erreichst mich über das Kontaktformular im Impressum oben. Name, E-Mail-Adresse und Nachricht gehen dabei per E-Mail an mich, verschickt über Resend (siehe „E-Mails über Resend“). Auf der Website wird davon nichts gespeichert. Ich nutze die Angaben nur, um dir zu antworten, und lösche die Mail, wenn die Sache erledigt ist (Art. 6 Abs. 1 lit. b und f DSGVO). Gegen Missbrauch hält der Server deine IP-Adresse dabei im Arbeitsspeicher fest, höchstens zehn Minuten nach deiner letzten Nachricht (siehe „Hosting und Server-Logfiles“)."
    ),

    h3("Hosting und Server-Logfiles"),
    p(
      "Boop läuft auf einem Server der Hetzner Online GmbH, Industriestr. 25, 91710 Gunzenhausen, Deutschland; mit Hetzner besteht ein Vertrag zur Auftragsverarbeitung. Dort laufen auch die Spiele, und dort liegt die Datenbank mit dem Wenigen, was Boop dauerhaft speichert."
    ),
    p(
      "Bei jedem Aufruf verarbeitet der Server technisch notwendige Daten in Server-Logfiles (IP-Adresse, Datum und Uhrzeit, aufgerufene Adresse, Browsertyp und Betriebssystem), um die Website auszuliefern und vor Angriffen zu schützen. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO; mein berechtigtes Interesse ist ein sicherer, funktionierender Betrieb."
    ),
    p(
      "Gegen Missbrauch, etwa zu viele neue Teams, ausprobierte Codes, Nachrichten oder Zählimpulse von einer Adresse, hält der Server IP-Adressen außerdem im Arbeitsspeicher fest: bei der Statistik, beim Beitreten zu einem Team und beim Laden einer Spielkarte höchstens eine Minute, beim Kontaktformular und beim Erstellen eines Teams höchstens zehn Minuten nach der letzten Anfrage von dieser Adresse. Danach vergisst er sie von selbst; auf einen Datenträger geschrieben werden sie nie. Rechtsgrundlage ist auch hier Art. 6 Abs. 1 lit. f DSGVO."
    ),

    h3("Teams und Spiele"),
    p(
      "Zum Spielen brauchst du kein Konto. Du erstellst ein Team oder trittst mit einem Teamcode bei und gibst dafür einen Namen an. Es muss nicht dein echter sein. Verarbeitet werden dann: dieser Name, der Avatar und die Farbe, die du dir aussuchst, die Sprache, in der du Boop liest, ob du gerade verbunden bist und was du im Spiel tust, also deine Zeichnungen, die Wörter, die du streichst oder vorschlägst, deine Stimme und was du im Chat schreibst. Name, Avatar, Zeichnungen, Spielzüge und Chat sehen alle in deinem Team; wer den Teamcode kennt, kann beitreten."
    ),
    p(
      "Das alles liegt nur im Arbeitsspeicher des Servers und wird nicht in die Datenbank geschrieben. Deinen Namen, deine Züge und deine Nachrichten im Chat vergisst der Server, wenn du das Team verlässt oder nach einer Runde ohne Aktivität entfernt wirst. Nur Zeichnungen, die schon aufgedeckt sind, und was für die Trophäen am Ende zählt, etwa wie schnell du gezeichnet hast, behält er mit deinem Namen bis zum nächsten Spiel. Alles andere vergisst er mit dem ganzen Team: eine Stunde, nachdem alle weg sind, spätestens nach 24 Stunden. Solange die Seite offen ist, hält sie eine Verbindung zum Server, über die sie erfährt, was die anderen tun. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO: Ohne diese Angaben könnt ihr nicht zusammen spielen."
    ),
    p(
      "Am Ende eines Spiels könnt ihr neue Wörter vorschlagen und über sie abstimmen. Nur das Wort mit den meisten Stimmen wird dauerhaft gespeichert, mit seiner Sprache, der Zahl der Stimmen und dem Zeitpunkt, aber ohne Namen, Team oder sonst einen Hinweis darauf, von wem es kommt. Ich entscheide dann, ob es ins Spiel kommt. Schlag also bitte keine Namen von Leuten vor. Rechtsgrundlage ist, soweit dabei überhaupt personenbezogene Daten anfallen, Art. 6 Abs. 1 lit. f DSGVO; mein berechtigtes Interesse ist, dass das Spiel mit euren Ideen wächst."
    ),

    h3("E-Mails über Resend"),
    p(
      "Die Nachrichten aus dem Kontaktformular verschicke ich über den Versanddienst Resend (Resend, Inc., USA), der sie in meinem Auftrag zustellt (Auftragsverarbeitung). Resend erhält dafür deine E-Mail-Adresse und den Inhalt der Nachricht. Dabei können Daten in die USA übermittelt werden; abgesichert ist das durch die Standardvertragsklauseln der EU-Kommission (Art. 46 Abs. 2 lit. c DSGVO). Rechtsgrundlage für den Versand ist Art. 6 Abs. 1 lit. b und f DSGVO."
    ),

    h3("Cookies und Speicher auf deinem Gerät"),
    p(
      "Wenn du den Link eines Teams öffnest oder einem Team beitrittst, setzt Boop ein Cookie mit einer zufälligen Kennung, an der der Server erkennt, welcher Platz im Team deiner ist, auch nach einem Neuladen der Seite. Es wird nur an die Adressen dieses Teams geschickt, gilt höchstens 24 Stunden und wird gelöscht, wenn du das Team verlässt. Beim Beitreten kommt ein zweites dazu. Es merkt sich den Namen, den Avatar und die Farbe, die du zuletzt gewählt hast, damit du sie beim nächsten Team oder in einem anderen Spiel nicht neu eingeben musst. Es gilt ein Jahr und enthält keine Kennung. Löschen kannst du beide jederzeit in den Einstellungen deines Browsers. Beide sind für die Funktion, die du nutzt, unbedingt erforderlich und brauchen keine Einwilligung (§ 25 Abs. 2 Nr. 2 TDDDG)."
    ),
    p(
      "Weitere Cookies gibt es nicht. Boop nutzt keine Tracking- oder Werbe-Cookies und keine Analyse- oder Tracking-Dienste Dritter."
    ),

    h3("Anonyme Statistik"),
    p(
      "Damit ich sehe, ob und wie Boop genutzt wird, meldet die Seite beim Aufruf einer Seite und bei einigen Aktionen (zum Beispiel „Team eröffnet“ oder „Spiel gestartet“) eine kurze Nachricht an meinen Server. Gespeichert werden nur grobe Angaben: die aufgerufene Seite (ohne den Teamcode), die grobe Herkunft (etwa „Google“ oder „direkt“, nie die vollständige Adresse), die Geräteklasse (Handy, Tablet oder Computer), Betriebssystem und Browser mit Hauptversion, bei einer Aktion ihre Art (nie ihr Inhalt) sowie der Zeitpunkt."
    ),
    p(
      "Dafür werden keine Cookies gesetzt, keine IP-Adressen gespeichert und keine Kennungen vergeben. Einzelne Einträge lassen sich weder einer Person noch einem Team zuordnen und auch nicht miteinander verknüpfen. Die Einträge werden nach 90 Tagen gelöscht. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO; mein berechtigtes Interesse ist, Boop zu verbessern. Sendet dein Browser das Signal „Global Privacy Control“, wird nichts gezählt."
    ),

    h3("Speicherdauer"),
    p(
      "Es gelten die Fristen, die oben jeweils genannt sind: Teams und alles darin höchstens 24 Stunden, die anonyme Statistik 90 Tage, Nachrichten aus dem Kontaktformular, bis die Sache erledigt ist. Vorgeschlagene Wörter bleiben gespeichert, ohne Bezug zu dir."
    ),

    h3("Deine Rechte"),
    p(
      "Du hast das Recht auf Auskunft über deine Daten (Art. 15 DSGVO), auf Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20) und Widerspruch gegen Verarbeitungen, die auf einem berechtigten Interesse beruhen (Art. 21 DSGVO)."
    ),
    p(
      "Schreib mir dafür über das Kontaktformular oben. Weil es keine Konten gibt und Teams schnell gelöscht werden, kann ich aber meist keine Daten finden, die sich dir zuordnen lassen."
    ),
    p(
      "Außerdem kannst du dich bei einer Datenschutzaufsichtsbehörde beschweren, zum Beispiel bei der deines Wohnorts."
    ),

    h3("Keine automatisierten Entscheidungen"),
    p(
      "Boop trifft keine automatisierten Entscheidungen über dich und erstellt kein Profil von dir (Art. 22 DSGVO)."
    ),

    h3("Änderungen"),
    p(
      "Wenn sich Boop ändert, passe ich diesen Text an. Es gilt die hier veröffentlichte Fassung."
    ),
    p("Stand: ", updated()),

    h2("Rechte"),
    p(
      "Software und Gestaltung von Boop sind von mir. Alle Rechte vorbehalten. Was du selbst zeichnest, gehört dir. Mehr von mir findest du auf ",
      siteLink("website", "mxwr.de"),
      "."
    ),
  ]);

const english = () =>
  root([
    h2("Legal notice"),
    h3("Information pursuant to § 5 DDG (German Digital Services Act)"),
    address(),
    h3("Contact"),
    contactForm(),
    h3("Responsible for content pursuant to § 18 (2) MStV"),
    address(),

    h2("Privacy"),
    p(
      "Boop is a little collection of games you play together in the browser. You don't need an account. Here you can read which data is processed, what I need it for, how long I keep it and what you can do."
    ),
    h3("Controller"),
    p("The controller responsible for processing your data is:"),
    address(),
    p(
      "You can reach me through the contact form in the legal notice above. Your name, email address and message reach me by email, sent through Resend (see “Emails via Resend”). Nothing of it is stored on the site. I use the details only to answer you and delete the mail once the matter is settled (Art. 6 (1) (b) and (f) GDPR). Against abuse the server holds your IP address in memory as it does so, for at most ten minutes after your last message (see “Hosting and server logs”)."
    ),

    h3("Hosting and server logs"),
    p(
      "Boop runs on a server of Hetzner Online GmbH, Industriestr. 25, 91710 Gunzenhausen, Germany, under a data processing agreement. The games run there too, and so does the database with the little that Boop keeps for good."
    ),
    p(
      "With every request the server processes technically necessary data in server logs (IP address, date and time, requested address, browser type and operating system), to deliver the site and protect it from attacks. Legal basis: Art. 6 (1) (f) GDPR; my legitimate interest is a secure, working service."
    ),
    p(
      "To prevent abuse, such as too many new teams, codes tried, messages or counting signals from one address, the server also holds IP addresses in memory: for the statistics, joining a team and loading a game card at most one minute, for the contact form and creating a team at most ten minutes after the last request from that address. Then it forgets them by itself; they are never written to disk. Legal basis, here too: Art. 6 (1) (f) GDPR."
    ),

    h3("Teams and games"),
    p(
      "You don't need an account to play. You create a team or join one with a team code and enter a name. It doesn't have to be your real one. The following is then processed: this name, the avatar and color you pick, the language you read Boop in, whether you're connected right now, and what you do in the game, that is your drawings, the words you strike or suggest, your vote and what you write in the chat. Everyone in your team sees your name, avatar, drawings, moves and chat; whoever knows the team code can join."
    ),
    p(
      "All of this is only held in the server's memory and never written to the database. The server forgets your name, your moves and your chat messages when you leave the team or are removed after a round without activity. Only drawings already revealed and what counts for the trophies at the end, such as how fast you drew, are kept with your name until the next game. Everything else is forgotten along with the whole team: one hour after everyone has left, after 24 hours at the latest. While the page is open, it keeps a connection to the server through which it learns what the others are doing. Legal basis: Art. 6 (1) (b) GDPR. Without these details you can't play together."
    ),
    p(
      "At the end of a game you can suggest new words and vote on them. Only the word with the most votes is stored permanently, with its language, the number of votes and the time, but without names, team or any other hint of who it came from. I then decide whether it gets into the game. So please don't suggest people's names. Legal basis, as far as this involves personal data at all: Art. 6 (1) (f) GDPR; my legitimate interest is that the game grows with your ideas."
    ),

    h3("Emails via Resend"),
    p(
      "I send the messages from the contact form through the mail service Resend (Resend, Inc., USA), which delivers them on my behalf (data processing). For this, Resend receives your email address and the content of the message. Data may be transferred to the USA in the process; this is safeguarded by the European Commission's standard contractual clauses (Art. 46 (2) (c) GDPR). Legal basis for sending: Art. 6 (1) (b) and (f) GDPR."
    ),

    h3("Cookies and storage on your device"),
    p(
      "When you open a team's link or join a team, Boop sets a cookie with a random identifier that tells the server which seat in the team is yours, also after reloading the page. It is only sent to this team's addresses, is valid for 24 hours at most and is deleted when you leave the team. Joining adds a second one. It remembers the name, avatar and color you picked last, so you don't have to enter them again for the next team or in another game. It is valid for a year and holds no identifier. You can delete both in your browser's settings at any time. Both are strictly necessary for the feature you use and need no consent (§ 25 (2) no. 2 TDDDG)."
    ),
    p(
      "There are no other cookies. Boop uses no tracking or advertising cookies and no third-party analytics or tracking services."
    ),

    h3("Anonymous statistics"),
    p(
      "So I can see whether and how Boop is used, the site sends a short note to my server when a page is opened and on a few actions (for example “team opened” or “game started”). Only coarse details are stored: the page (without the team code), a coarse source (such as “Google” or “direct”, never the full address), the device class (phone, tablet or computer), operating system and browser with their major version, for an action its kind (never its content) and the time."
    ),
    p(
      "No cookies are set for this, no IP addresses stored and no identifiers assigned. Single entries can neither be traced to a person or a team nor linked to each other. The entries are deleted after 90 days. Legal basis: Art. 6 (1) (f) GDPR; my legitimate interest is improving Boop. If your browser sends the “Global Privacy Control” signal, nothing is counted."
    ),

    h3("Retention"),
    p(
      "The periods named above apply: teams and everything in them 24 hours at most, the anonymous statistics 90 days, messages from the contact form until the matter is settled. Suggested words stay stored, without any link to you."
    ),

    h3("Your rights"),
    p(
      "You have the right of access to your data (Art. 15 GDPR), rectification (Art. 16), erasure (Art. 17), restriction of processing (Art. 18), data portability (Art. 20) and to object to processing based on a legitimate interest (Art. 21 GDPR)."
    ),
    p(
      "For any of these, write to me through the contact form above. As there are no accounts and teams are soon deleted, I usually can't find any data that could be linked to you."
    ),
    p(
      "You also have the right to lodge a complaint with a data protection supervisory authority, for example the one where you live."
    ),

    h3("No automated decisions"),
    p(
      "Boop makes no automated decisions about you and doesn't profile you (Art. 22 GDPR)."
    ),

    h3("Changes"),
    p(
      "When Boop changes, I update this text. The version published here applies."
    ),
    p("Last updated: ", updated()),

    h2("Rights"),
    p(
      "Boop's software and design are mine. All rights reserved. What you draw yourself is yours. You'll find more of my work at ",
      siteLink("website", "mxwr.de"),
      "."
    ),
  ]);

/** The legal text in a language, as Lexical JSON. */
export const legalSeed = (locale: Locale) =>
  locale === "de" ? german() : english();
