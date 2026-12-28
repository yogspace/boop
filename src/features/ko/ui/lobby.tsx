import { MARKERS } from "@/features/rooms/colors";
import { dictionaryOf } from "@/i18n/dictionaries";
import { News } from "./pace";
import { Playground } from "./playground";
import type { ScreenProps } from "./screen";
import { Setup } from "./setup";

/**
 * Before the game: the field to meet in and how it goes, and below, in one's
 * own color, what one picks for oneself. What the host sets is in the bar at
 * the bottom (GameSetup).
 */
export const Lobby = (props: ScreenProps) => {
  const { locale, view } = props;
  const t = dictionaryOf(locale).ko;
  return (
    <div className="flex flex-col gap-8">
      <News locale={locale} state={view.state} />
      <div className="grid items-start gap-x-10 gap-y-8 lg:grid-cols-[1.4fr_1fr]">
        <Playground {...props} />
        <section className="max-lg:order-last">
          <h2 className="mb-4 text-2xl">{t.howTitle}</h2>
          <ol className="flex flex-col gap-4">
            {t.how.map((text, i) => (
              <li className="flex gap-3" key={text}>
                <span
                  className="w-6 shrink-0 font-black text-4xl leading-8"
                  style={{ color: MARKERS[i] }}
                >
                  {i + 1}
                </span>
                <span className="text-pretty">{text}</span>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-pretty text-muted text-sm">{t.clockHint}</p>
        </section>
        <div className="lg:col-span-2">
          <Setup {...props} />
        </div>
      </div>
    </div>
  );
};
