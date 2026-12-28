import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { ArrowRight, Underline } from "@/components/doodles";
import { BADGE, LinkButton } from "@/components/ui";
import { JoinAny } from "@/features/games/join-any";
import { GAMES, type GameSlug } from "@/features/games/list";
import { demo } from "@/features/ko/demo";
import { PLAYERS } from "@/features/ko/protocol";
import { MARKERS } from "@/features/rooms/colors";
import { getDictionary } from "@/features/translations/get-texts";
import { isLocale, LOCALES } from "@/i18n/config";
import { serverUrl } from "@/lib/server-url";

type Props = { params: Promise<{ locale: string }> };

export const generateMetadata = async ({
  params,
}: Props): Promise<Metadata> => {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return {
    alternates: {
      canonical: `/${locale}`,
      languages: Object.fromEntries(LOCALES.map((l) => [l, `/${l}`])),
    },
  };
};

/** Each game's picture and how many can play. */
const FACTS: Record<GameSlug, { players: { min: number; max: number } }> = {
  ko: { players: PLAYERS },
};

const KoPicture = () => {
  const { width, height, dots, ink } = demo();
  return (
    <svg
      aria-hidden="true"
      className="w-full"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox={`0 0 ${width} ${height}`}
    >
      <path className="stroke-[#a3a39e]" d={dots} strokeWidth={5.5} />
      {/* Drawn once, as the page opens. */}
      <path
        className="animate-draw"
        d={ink}
        pathLength={1}
        stroke={MARKERS[1]}
        strokeDasharray="1 1"
        strokeWidth={13}
      />
    </svg>
  );
};

/** The hub: what Boop is, a way in with a code, and the games. */
const HubPage = async ({ params }: Props) => {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  const [before, word, after] = t.hub.title;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
      <script
        // biome-ignore lint/security/noDangerouslySetInnerHtml: structured data of our own texts, "<" escaped
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebApplication",
            name: "Boop",
            url: `${serverUrl()}/${locale}`,
            description: t.meta.description,
            applicationCategory: "GameApplication",
            operatingSystem: "Any",
            inLanguage: locale,
            offers: { "@type": "Offer", price: 0, priceCurrency: "EUR" },
          }).replace(/</g, "\\u003c"),
        }}
        type="application/ld+json"
      />
      <section className="grid items-end gap-10 py-10 sm:py-16 lg:grid-cols-[1.6fr_1fr]">
        <div>
          <h1 className="text-balance text-5xl leading-[1.02] sm:text-7xl">
            {before}
            <span className="relative inline-block">
              {word}
              <Underline className="absolute -bottom-[0.14em] left-0 h-[0.2em] w-full" />
            </span>
            {after}
          </h1>
          <p className="mt-7 max-w-xl text-pretty text-lg sm:text-xl">
            {t.hub.lead}
          </p>
        </div>
        <div>
          <h2 className="mb-3 text-xl">{t.hub.joinTitle}</h2>
          <JoinAny locale={locale} />
        </div>
      </section>

      <section className="pb-10">
        <h2 className="mb-6 text-3xl">{t.hub.games}</h2>
        {GAMES.map((slug) => {
          const game = t.games[slug];
          const { min, max } = FACTS[slug].players;
          return (
            <article
              className="scribble scribble-tone grid items-center gap-6 rounded-[32px] p-5 sm:p-8 md:grid-cols-[1.25fr_1fr] md:gap-10"
              key={slug}
              style={{ "--tone": MARKERS[1] } as CSSProperties}
            >
              <KoPicture />
              <div>
                <h3 className="text-4xl sm:text-5xl">{game.name}</h3>
                <p className="mt-3 text-pretty text-lg">{game.tagline}</p>
                <p className="mt-4 flex flex-wrap gap-2.5">
                  <span className={BADGE}>{game.players(min, max)}</span>
                  <span className={BADGE}>{game.kind}</span>
                </p>
                <LinkButton
                  className="mt-7"
                  href={`/${locale}/${slug}`}
                  size="lg"
                  variant="go"
                >
                  {t.hub.open}
                  <ArrowRight className="h-5 w-6" />
                </LinkButton>
              </div>
            </article>
          );
        })}
        <p className="mt-8 text-center text-muted">{t.hub.soon}</p>
      </section>
    </div>
  );
};

export default HubPage;
