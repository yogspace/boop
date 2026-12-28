import path from "node:path";
import { fileURLToPath } from "node:url";
import { mongooseAdapter } from "@payloadcms/db-mongodb";
import { resendAdapter } from "@payloadcms/email-resend";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import { de } from "@payloadcms/translations/languages/de";
import { en } from "@payloadcms/translations/languages/en";
import { buildConfig } from "payload";
import sharp from "sharp";
import { seedAdmin } from "@/features/admin/seed-admin";
import { SEEDS_PATH } from "@/features/admin/seeds/definitions";
import { seedEndpoint } from "@/features/admin/seeds/endpoint";
import { Users } from "@/features/admin/users";
import { Actions } from "@/features/analytics/collections/actions";
import { PageViews } from "@/features/analytics/collections/page-views";
import { Analytics } from "@/features/analytics/global";
import { Legal } from "@/features/legal/global";
import { Site } from "@/features/site/global";
import { Translations } from "@/features/translations/global";
import { WordSuggestions, Words } from "@/features/words/collections";
import { seedFirstWords } from "@/features/words/seed";
import { LOCALES } from "@/i18n/config";
import { devMailAdapter } from "@/lib/dev-mail";
import { mailSender } from "@/lib/mail";
import { serverUrl } from "@/lib/server-url";

const dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Boop's CMS – what the owner looks after. Each feature brings its
 * collections, globals and endpoints (src/features/*); this file only puts
 * them together:
 *
 * - admin      the CMS logins and the Seeds page
 * - words      the words to draw, and those players suggested
 * - analytics  anonymous statistics and the mail report
 * - site/legal the owner's address and link, imprint and privacy
 * - translations the texts of the site, editable – the code brings them
 *              along (i18n/dictionaries.ts)
 *
 * NOT here: the games. Teams, players and drawings live in memory
 * (features/rooms) and never touch Payload; the one bridge between the two
 * is features/words/source.ts.
 *
 * Everything that differs between machines comes from the environment (see
 * .env.example).
 */

const sender = mailSender();

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: { baseDir: dirname },
    meta: {
      // Payload puts its own space before it.
      titleSuffix: "· Boop",
      icons: [{ rel: "icon", type: "image/svg+xml", url: "/icon.svg" }],
    },
    components: {
      // Boop's word mark over the login, its “b” on top of every page.
      graphics: {
        Logo: "@/features/admin/graphics#AdminLogo",
        Icon: "@/features/admin/graphics#AdminIcon",
      },
      beforeDashboard: ["@/features/words/admin/inbox#WordInbox"],
      afterNavLinks: ["@/features/admin/seeds/seeds-nav-link#SeedsNavLink"],
      views: {
        seeds: {
          Component: "@/features/admin/seeds/seeds-view#SeedsView",
          path: SEEDS_PATH,
          meta: { title: "Seeds" },
        },
      },
    },
    timezones: {
      supportedTimezones: [
        { label: "Deutschland / Berlin", value: "Europe/Berlin" },
      ],
      defaultTimezone: "Europe/Berlin",
    },
  },
  i18n: {
    supportedLanguages: { de, en },
    fallbackLanguage: "de",
  },
  // The admin's groups follow this order.
  collections: [Users, Words, WordSuggestions, PageViews, Actions],
  // Analytics last – its own group, at the very bottom.
  globals: [Site, Legal, Translations, Analytics],
  endpoints: [seedEndpoint],
  // The admin's login cookie, `boop-token`. Only sent along from our own
  // pages.
  cookiePrefix: "boop",
  csrf: [serverUrl()],
  // One more way in to keep closed (src/access) that nobody uses.
  graphQL: { disable: true },
  editor: lexicalEditor(),
  localization: {
    locales: LOCALES.map((code) => ({
      code,
      label: code === "de" ? "Deutsch" : "English",
    })),
    defaultLocale: "de",
    fallback: true,
  },
  // Without a Resend key (locally) the mails' links go to the server log.
  email: process.env.RESEND_API_KEY
    ? resendAdapter({
        apiKey: process.env.RESEND_API_KEY,
        defaultFromAddress: sender.address,
        defaultFromName: sender.name,
      })
    : devMailAdapter(),
  db: mongooseAdapter({
    url: process.env.DATABASE_URL ?? "",
    connectOptions: {
      serverSelectionTimeoutMS: 5000,
      // Close idle sockets before the Docker network quietly drops them –
      // otherwise the next query after a pause takes a dead one (ECONNRESET).
      maxIdleTimeMS: 10_000,
      retryReads: true,
      retryWrites: true,
    },
  }),
  secret: process.env.PAYLOAD_SECRET ?? "",
  sharp,
  typescript: {
    outputFile: path.resolve(dirname, "payload-types.ts"),
  },
  // At start only what a new database can't do without: the first admin
  // (from the environment) and words to play with. The rest of the seeds run
  // from the admin's Seeds page. Errors must not stop the start.
  onInit: async (payload) => {
    for (const seed of [seedAdmin, seedFirstWords]) {
      try {
        await seed(payload);
      } catch (error) {
        payload.logger.warn(
          `Seeding skipped: ${error instanceof Error ? error.message : error}`
        );
      }
    }
  },
});
