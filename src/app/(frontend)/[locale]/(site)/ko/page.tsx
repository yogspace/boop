import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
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

/** Kritzel-Omen: /de/ko, with a team /de/ko?tc=BKRTM. */
const Page = async ({ params }: Props) => {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    // The code is only known in the browser – the page is the same for all.
    <Suspense>
      <KoPage locale={locale} />
    </Suspense>
  );
};

export default Page;
