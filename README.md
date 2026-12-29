# Boop

Small online games for a group of friends. No accounts: one person opens a team, the others join with its code. Everything looks as if drawn with a marker. Colors have a meaning: each player has their own, green goes on or is right, red leaves or is wrong (`src/styles.css`). Each game has a color scheme for its page, too (`LOOKS` in `src/features/games/list.ts`). For Kritzel-Omen it is blue, and what the host sets is in a stronger blue.

Live: [boop.mxwr.de](https://boop.mxwr.de)

The first game is **Kritzel-Omen** (`/ko`). Everyone gets a word and a card full of dotted lines and draws the word, but only along the lines. Then all words lie on the table, mixed with as many that nobody drew. In turn, everyone strikes one that nobody drew. Each drawn word that gets struck is a mistake for the whole team.

The stamp calendar this repository used to be is kept in the branch `stamps`.

## Stack

- **Next.js 16** (App Router, `src/proxy.ts` for the language redirect), **React 19**, **Tailwind CSS 4**, **Motion**
- **Payload 3** (CMS) on **MongoDB**, for texts, words and statistics. The games run without it.
- **Resend** for mail (contact form, statistics report)
- **Biome** (format and lint), **Vitest**, **pnpm**
- Docker image on GHCR, deployed to a Hetzner server behind Caddy

## Structure

Each feature lives in `src/features/<name>/` and brings its own rules, routes and UI. `src/payload.config.ts` only puts the CMS parts together.

| Feature | What it does |
|---|---|
| `rooms` | Teams for any game: codes, members, live updates, pointers, chat, name, face and color |
| `games` | The list of games (`list.ts`) and their rules on the server (`registry.ts`) |
| `ko` | Kritzel-Omen: rules (`server/game.ts`), cards (`card.ts`), the pen (`ink.ts`), screens (`ui/`) |
| `words` | The words to draw, the players' suggestions and the admin's yes or no |
| `site`, `legal` | Settings, imprint, privacy policy, contact form |
| `translations` | The interface texts in the CMS |
| `analytics` | Anonymous statistics (no cookies, no IP), charts in the admin, a report by mail |
| `transitions` | Page transitions with the View Transitions API |
| `admin` | CMS logins, the first admin, the Seeds page |

Pages are in `src/app/(frontend)/[locale]/` (`de`, `en`), texts in `src/i18n/dictionaries/`.

## Teams

A team is a room in the server's memory (`rooms/server/store.ts`). Nothing about it is written to the database: no names, no drawings, no results. A restart or a deploy ends all running games. This needs exactly one server process.

- **Address:** `/ko?tc=CODE`. Without a language it redirects to the visitor's own.
- **Browser to server:** `POST /next/rooms/:code` with JSON (knock, join, look, leave, remove, point, say, play).
- **Server to browser:** `GET /next/rooms/:code/live`, Server-Sent Events. Each member gets the room as they may see it, so nobody can read another player's word.
- **Cookies:** one per room to come back after a reload, one with the name, face and color last used.
- **The host** sets up the game, starts it, can pause it and can remove people.
- **Pointers** (`rooms/ui/pointers.tsx`): screens are laid out differently, so a pointer only shows where it means the same to everybody. In a `LiveField`, a box with the same proportions on every screen, it is a cursor with name and face. On other things, such as a word on the table, the faces of whoever is there show up. The pointer of whoever's turn it is is bigger.
- **Chat** (`rooms/ui/chat.tsx`): open whenever the game says so, in Kritzel-Omen not while drawing and striking. The room keeps the last 50 lines in memory; whoever leaves takes theirs along.

### Adding a game

1. Write the rules as a `Game` (`rooms/server/game.ts`): `create`, `act`, `view`, `loose`, `chats`, and `alarm` and `ring` if it has a clock.
2. Add it to `games/list.ts` and `games/registry.ts`.
3. Make a page that wraps its screens in `RoomPage`, and put `Chat` where there is room for it.

Teams, codes, names, live updates and pointers come with it.

## Kritzel-Omen

The phases: lobby, countdown (10 s), drawing, striking in turn, who drew what, and after the last round the result with all drawings. Beside it, whoever likes suggests new words and votes for one. The host can start a new game at any time.

- The host sets the number of rounds (3 to 10), the time to draw (20 s to 2 min) and normal or hard words before the game starts.
- Name, face and color can be changed until the game starts. The card and the density of its lines can be changed between rounds. While drawing, the lines can be turned in steps of 15 degrees, together with what is drawn on them. Each round begins with them straight again.
- At the end there are trophies (`ko/server/trophies.ts`): most rounds with the hardest card, quickest on average, most words struck rightly, most painted, most often not recognized. Equals share one; what everybody would get, nobody does.
- The next round starts by itself after a minute, or right away if the host says so. A bar at the bottom always has what matters right now: in the lobby the settings (the others see only the values), then the clock, the break and the main button. A break the host asks for in the middle of a round begins at its end.
- Whoever opens an invitation link sees the team at once and is asked for their name on top of it. Until then the others see them as not ready, and the game doesn't count them.
- Whoever does nothing for a whole round is out and can join again. Below two players the game goes back to the lobby.
- The field in the lobby is one card for the whole team. Everyone paints on its lines in their own color, and whoever comes last has the piece. It starts empty again with each new game.
- Cards are made on the server from a number (`/next/ko/cards/:seed`), so all players see exactly the same lines. The lines fill a circle around the card, so the frame is full at every angle.

## Words

**Content → Words** in the admin. A word has a field per language and a difficulty. A word that lacks a language only comes up in teams that don't need it. A difficulty with fewer than 60 words uses the list in the code (`words/defaults.ts`), and so does a server that can't reach the database.

At the end of a game the team can vote for a new word. The vote closes a minute after the first vote, ten seconds after everyone has voted, or when the host starts a new game. The winner shows up on the admin's dashboard and under **Suggested words**, in the language it was typed in. **Add** puts it into the list, with its name in the other language and its difficulty. **Discard** turns it down for good. Words that are already in the list never show up there.

## Interface texts

**Translations** in the admin, in German and English. The fields come from the keys in `src/i18n/dictionaries/`. An empty field shows the text from the code. **Seeds → Translations** writes new texts from the code into the CMS and never overwrites changed ones. Texts with placeholders (`{name}`) are checked when saving.

## Development

```bash
pnpm install
cp .env.example .env      # fill PAYLOAD_SECRET (openssl rand -hex 32)
make up-db                # MongoDB on localhost:27019
pnpm dev                  # http://localhost:3000
```

- The first admin: set `PAYLOAD_ADMIN_EMAIL` and `PAYLOAD_ADMIN_PASSWORD`, or create it at `/admin`.
- To play alone, open a second browser or a private window.
- After changing collections or texts: `pnpm generate:types`. After adding admin components: `pnpm generate:importmap`.
- Checks: `pnpm lint`, `pnpm typecheck`, `pnpm test`.

### Font

Boop uses **Satoshi** (Indian Type Foundry, ITF Free Font License). The license forbids redistribution, so the font is not in the repository: `scripts/prepare.mjs` downloads it into `public/fonts/` before `dev` and `build`. Without it the system font applies.

## Deploy

`make deploy` runs the checks and a production build, merges `development` into `main` and pushes. The pipeline (`.github/workflows/deploy.yml`) then tests again, builds the image and deploys it to `/opt/apps/boop`.

`make updatecheck` lists newer versions and `pnpm audit` advisories. `make update` applies them and runs the checks. Committing and deploying stay manual.

Repository **variables**: `NEXT_PUBLIC_SERVER_URL`, `MAIL_FROM`, optional `GOOGLE_SITE_VERIFICATION`.
Repository **secrets**: `HETZNER_HOST`, `HETZNER_USER`, `HETZNER_SSH_KEY`, `PAYLOAD_SECRET`, `RESEND_API_KEY`, `CRON_SECRET`, `MAIL_STATS_RECIPIENT`, `MAIL_CONTACT_RECIPIENT`, optional `PAYLOAD_ADMIN_EMAIL` and `PAYLOAD_ADMIN_PASSWORD` (first admin).

The server's `.env` is rewritten from them on every deploy. The image is built without a database, so after a deploy `/next/refresh` renders the pages anew with the CMS's texts.
