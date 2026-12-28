import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { MotionProvider } from "@/components/motion";
import { ScribbleDefs } from "@/components/scribble-defs";
import { PageViewTracker } from "@/features/analytics/page-view-tracker";
import { TransitionDone } from "@/features/transitions/link";
import { getDictionary, getTexts } from "@/features/translations/get-texts";
import { TextsProvider } from "@/features/translations/texts-provider";
import { isLocale, LOCALES } from "@/i18n/config";
import { serverUrl } from "@/lib/server-url";
import "@/styles.css";

// No `dynamicParams = false` here: Next applies it to every page below, and
// a public page renders on demand after its content changed in the admin
// ((site)/layout.tsx). The proxy sends anything without a language to one.
export const generateStaticParams = () => LOCALES.map((locale) => ({ locale }));

type Props = { params: Promise<{ locale: string }> };

export const generateMetadata = async ({
  params,
}: Props): Promise<Metadata> => {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getDictionary(locale);
  return {
    metadataBase: new URL(serverUrl()),
    title: { default: t.meta.title, template: `%s · ${t.meta.short}` },
    description: t.meta.description,
    keywords: t.meta.keywords,
    applicationName: "Boop",
    manifest: `/${locale}/manifest.webmanifest`,
    icons: {
      icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
      apple: "/icons/apple-touch-icon.png",
    },
    appleWebApp: { capable: true, title: "Boop", statusBarStyle: "default" },
    openGraph: {
      type: "website",
      siteName: "Boop",
      locale: locale === "de" ? "de_DE" : "en_US",
    },
    twitter: { card: "summary_large_image" },
    ...(process.env.GOOGLE_SITE_VERIFICATION && {
      verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
    }),
  };
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

/** The frame of every page in a language: font, marker, texts, statistics. */
const LocaleLayout = async ({
  children,
  params,
}: Props & { children: ReactNode }) => {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <html lang={locale}>
      <head>
        {/* The one font, self-hosted (styles.css) – early, so text doesn't jump. */}
        <link
          as="font"
          crossOrigin=""
          href="/fonts/Satoshi-Variable.woff2"
          rel="preload"
          type="font/woff2"
        />
      </head>
      <body>
        <ScribbleDefs />
        <MotionProvider>
          <TextsProvider texts={await getTexts()}>{children}</TextsProvider>
        </MotionProvider>
        <PageViewTracker />
        <TransitionDone />
      </body>
    </html>
  );
};

export default LocaleLayout;
