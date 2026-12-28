import type { ReactNode } from "react";
import { LocaleSwitch } from "@/components/locale-switch";
import { SiteFooter } from "@/components/site-footer";
import { Logo } from "@/components/ui";
import { getSite } from "@/features/site/get-site";
import { Link } from "@/features/transitions/link";
import { getDictionary } from "@/features/translations/get-texts";
import { isLocale } from "@/i18n/config";

// No `dynamicParams = false`: a page whose cache tag was expired (saving
// “Site” or the legal text in the admin – lib/cache.ts) has to be rendered
// again on demand, and with it Next answers 404 instead. Another language
// than the built ones never gets here: the proxy sends it to one, and the
// language's frame ([locale]/layout.tsx) says notFound().

/** The public pages' frame: logo and languages on top, the footer below. */
const SiteLayout = async ({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) => {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : "de";
  const t = await getDictionary(locale);
  const site = await getSite();
  return (
    // Never sideways: a drawn line may wobble past its box (scribble-draw
    // gives it room) – at the screen's edge it is cut here, rather than
    // letting the page scroll a little (iOS does). On the frame, not on
    // <html>/<body>: there `clip` only stops the finger, not the page.
    // Below a game's bar (features/ko/ui/dock.tsx) there is room to scroll the
    // footer out from under it.
    <div className="flex min-h-dvh flex-col overflow-x-clip has-[[data-dock]]:pb-40 lg:has-[[data-dock]]:pb-26">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-5 sm:px-6">
        <Link aria-label={t.nav.home} draggable={false} href={`/${locale}`}>
          <Logo className="text-[32px]" />
        </Link>
        <LocaleSwitch locale={locale} />
      </header>
      <main className="flex-1">{children}</main>
      <SiteFooter
        className="mt-10"
        locale={locale}
        owner={site.address.name}
        website={site.links.website}
      />
    </div>
  );
};

export default SiteLayout;
