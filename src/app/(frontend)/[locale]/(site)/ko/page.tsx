import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LOOKS } from "@/features/games/list";
import { KoPage } from "@/features/ko/ui/ko-page";
import { getDictionary } from "@/features/translations/get-texts";
import { isLocale, LOCALES } from "@/i18n/config";

type Props = { params: Promise<{ locale: string }> };

export const generateMetadata = async ({
  params,
}: Props): Promise<Metadata> => {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const { ko } = (await getDictionary(locale)).games;
  return {
    title: ko.name,
    description: ko.description,
    // Without the team code: every team's address is this one page.
    alternates: {
      canonical: `/${locale}/ko`,
      languages: Object.fromEntries(
        LOCALES.map((other) => [other, `/${other}/ko`])
      ),
    },
  };
};

export const viewport: Viewport = { themeColor: LOOKS.ko.paper };

/** Kritzel-Omen: /de/ko, with a team /de/ko?tc=BKRTM. */
const Page = async ({ params }: Props) => {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    // The code is only known in the browser – the page is the same for all.
    <div data-scheme={LOOKS.ko.scheme}>
      <Suspense>
        <KoPage locale={locale} />
      </Suspense>
    </div>
  );
};

export default Page;
