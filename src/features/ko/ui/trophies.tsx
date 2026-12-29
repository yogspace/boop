"use client";

import { m } from "motion/react";
import { SPRING } from "@/components/motion";
import { Avatar } from "@/features/rooms/ui/avatar";
import { Hopping } from "@/features/rooms/ui/pointers";
import type { Locale } from "@/i18n/config";
import { dictionaryOf } from "@/i18n/dictionaries";
import type { Trophy } from "../protocol";

/** A cup drawn with the marker, room in it for a face or two. */
const Cup = () => (
  <svg
    aria-hidden="true"
    className="h-full w-full overflow-visible"
    fill="none"
    stroke="var(--color-ink)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={3.6}
    viewBox="0 0 120 112"
  >
    <path d="M27 21C16 18.6 8.6 23.4 9.4 33.2C10.4 45.6 20.4 53.4 33.4 54.2" />
    <path d="M93.2 20.6C104.2 18.2 111.4 23.6 110.6 33.4C109.4 45.8 99.6 53.2 86.8 54" />
    <path
      d="M50.4 76.6C51 83.4 49.6 89.6 45.2 94.8C55 96.4 65.4 96.2 75 94.6C70.6 89.4 69 83.2 69.6 76.4"
      fill="var(--color-sun)"
    />
    <path
      d="M25.8 9.6C48.6 7.2 71.4 7.4 94.4 9.2C95.4 32 94.8 56.8 79.6 70.4C68.4 80.2 51.6 80 40.6 70.2C25.6 56.6 24.8 32.4 25.8 9.6Z"
      fill="var(--color-sun)"
    />
    <path
      d="M36.4 97.2C52 94.6 68.4 94.8 84 97C85.2 100.6 85.4 104.4 84.6 108C68.4 109.8 51.8 109.8 35.6 108.2C34.8 104.4 35.2 100.8 36.4 97.2Z"
      fill="var(--color-card)"
    />
    <path d="M34.4 20.4C34.6 28.6 35.4 36.4 38 43.6" strokeWidth={2.8} />
  </svg>
);

/** What someone was best at, their faces on the cup. */
const Won = ({
  trophy: { kind, who, value },
  at,
  locale,
}: {
  trophy: Trophy;
  at: number;
  locale: Locale;
}) => {
  const t = dictionaryOf(locale).ko;
  return (
    <m.li
      animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }}
      className="group flex w-[30%] min-w-26 max-w-44 flex-col items-center text-center"
      initial={{ opacity: 0, scale: 0.4, y: -50, rotate: at % 2 ? 14 : -14 }}
      transition={{ ...SPRING.bouncy, delay: 0.35 + at * 0.16 }}
    >
      <div className="relative h-20 w-[5.4rem] transition-transform duration-200 group-hover:-rotate-6 group-hover:scale-110 sm:h-24 sm:w-[6.4rem]">
        <Cup />
        <span className="absolute inset-x-[22%] top-[9%] flex h-[56%] items-center justify-center">
          {who.map(({ id, avatar, color }) => (
            <Hopping by={id} className="-mx-1" key={id}>
              <Avatar
                avatar={avatar}
                className={
                  who.length > 2
                    ? "h-5 w-5"
                    : who.length > 1
                      ? "h-7 w-7"
                      : "h-10 w-10 sm:h-12 sm:w-12"
                }
                color={color}
              />
            </Hopping>
          ))}
        </span>
      </div>
      <p className="mt-2 font-black leading-tight">{t.trophy[kind]}</p>
      <p className="mt-0.5 max-w-full font-bold text-sm [overflow-wrap:anywhere]">
        {who.map(({ name }) => name).join(", ")}
      </p>
      <p className="text-balance text-muted text-xs sm:text-sm">
        {t.trophyFor[kind](value)}
      </p>
    </m.li>
  );
};

/** Who was best at what in this game. One after the other, they land. */
export const Trophies = ({
  locale,
  trophies,
}: {
  locale: Locale;
  trophies: Trophy[];
}) => {
  if (!trophies.length) return null;
  return (
    <ul
      aria-label={dictionaryOf(locale).ko.trophies}
      className="flex flex-wrap justify-center gap-x-[3%] gap-y-6 lg:flex-nowrap"
    >
      {trophies.map((trophy, at) => (
        <Won at={at} key={trophy.kind} locale={locale} trophy={trophy} />
      ))}
    </ul>
  );
};
