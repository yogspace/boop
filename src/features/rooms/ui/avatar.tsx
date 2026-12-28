import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { AVATARS } from "../avatars";
import { markerOf } from "../colors";

/** Two dots to look out of, at a distance around a middle. */
const Eyes = ({
  x = 24,
  y,
  gap = 5,
}: {
  x?: number;
  y: number;
  gap?: number;
}) => <path d={`M${x - gap} ${y}v.01M${x + gap} ${y}v.01`} strokeWidth={4.6} />;

/**
 * The faces: things a fortune-teller has around, each a few marker lines in
 * a 48 × 48 picture, all with the same two dots for eyes.
 */
const FACES: { de: string; en: string; art: ReactNode }[] = [
  {
    de: "Kristallkugel",
    en: "Crystal ball",
    art: (
      <>
        <path d="M24 5.5C34 5 40.5 12 40 21.500C39.5 31 33 37 23.5 36.500C14 36 7.5 30 8 20.500C8.5 12 14.5 6 24 5.500Z" />
        <path d="M13 42.500C15 38.5 17 36 18 35.500M35 42.500C33.5 39 31.5 36.5 30 35.500M10.5 43C19 42 29 42 37.5 43" />
        <path d="M14 17C15.5 13.5 18 11.5 21 11" />
        <Eyes y={22} />
        <path d="M21 28C23 30 25.5 30 27.5 28" />
      </>
    ),
  },
  {
    de: "Gespenst",
    en: "Ghost",
    art: (
      <>
        <path d="M9 42C10 33 8 24 10.5 16C13 8 18 5 24.5 5C32 5.5 37 10 38 18C39 26 38 34 39.5 41.500C36 43 34.5 38.5 31.5 38C28.5 38 27.5 42.5 24 42.500C20.5 42.5 19.5 38 16.5 38C13.5 38.5 12 43.5 9 42Z" />
        <Eyes y={18} />
        <path d="M24 25C26 25 26.5 30 24 30C21.5 30 22 25 24 25Z" />
      </>
    ),
  },
  {
    de: "Katze",
    en: "Cat",
    art: (
      <>
        <path d="M9.5 6C12 9 15 11 17.5 13C22 11.5 27 11.5 31 13C34 11 36.5 8.5 39 6C40.5 13 41 20 40.5 27C39.5 36 33 41.5 24 41.500C15 41.5 8.5 36 7.5 27C7 20 8 12 9.5 6Z" />
        <Eyes gap={7} y={24} />
        <path d="M22 30.500H26L24 33ZM3 28L10 29.500M3.5 35L10 33.500M45 28L38 29.500M44.5 35L38 33.5" />
      </>
    ),
  },
  {
    de: "Eule",
    en: "Owl",
    art: (
      <>
        <path d="M10 7C14 11 19 10.5 24 10.500C29 10.5 34 11 38 7C40 14 40.5 22 39.5 29C38 38 32 43 24 43C16 43 10 38 8.5 29C7.5 22 8 14 10 7Z" />
        <path d="M17 14.500C21 14.5 23.5 17 23.5 21C23.5 25 21 27.5 17 27.500C13 27.5 11 25 11 21C11 17 13 14.5 17 14.500ZM31 14.500C35 14.5 37 17 37 21C37 25 35 27.5 31 27.500C27 27.5 24.5 25 24.5 21C24.5 17 27 14.5 31 14.500Z" />
        <Eyes gap={7} y={21} />
        <path d="M22 28.500L24 32L26 28.500M17 35.500L19 37.500L21 35.500M27 35.500L29 37.500L31 35.5" />
      </>
    ),
  },
  {
    de: "Mond",
    en: "Moon",
    art: (
      <>
        <path d="M30 5C18 4 8 12 8 24C8 36 18 44 31 42.500C24 39 20 32.5 20 24C20 15.5 24 9 30 5Z" />
        <path d="M13 20.500v.01" strokeWidth={4.6} />
        <path d="M11.5 28C13 30.5 15 31 17 30.500M35 12L36.5 16L40.5 17.500L36.5 19L35 23L33.5 19L29.5 17.500L33.5 16Z" />
        <path d="M37 31v.01" strokeWidth={4} />
      </>
    ),
  },
  {
    de: "Pilz",
    en: "Mushroom",
    art: (
      <>
        <path d="M5 24C5 13 13 5.5 24 5.500C35 5.5 43 13 43 24C37 27.5 11 27.5 5 24Z" />
        <path d="M16.5 27C17.5 32 15 36 15.5 40.500C20 43.5 28 43.5 32.5 40.500C33 36 30.5 32 31.5 27" />
        <path d="M14 13C16 12 18 13 18 15.500C18 18 14 18.5 13 16.500C12.5 15 13 13.5 14 13ZM29 10.500C32 10 34 11.5 34 14C34 17 29 17 28 14.500C27.5 12.5 28 11 29 10.500Z" />
        <Eyes gap={4} y={33} />
        <path d="M22.5 37.500C23.5 38.5 24.5 38.5 25.5 37.5" />
      </>
    ),
  },
  {
    de: "Hexenhut",
    en: "Witch's hat",
    art: (
      <>
        <path d="M4 30C10 25.5 13 26.5 15 25C18 18 20 11 28 5C28 9 31 11 36 11C32 13 31.5 18 33.5 25C36 26.5 39 26 44 30C34 35.5 14 35.5 4 30Z" />
        <path d="M14.5 25.500C20 28.5 28 28.5 33.5 25.5" />
        <path d="M12.5 34C13.5 40 18 43.5 24 43.500C30 43.5 34.5 40 35.5 34" />
        <Eyes y={37.5} />
      </>
    ),
  },
  {
    de: "Auge",
    en: "Eye",
    art: (
      <>
        <path d="M4 27C10 17.5 16 14 24 14C32 14 38 17.5 44 27C38 36 32 39.5 24 39.500C16 39.5 10 36 4 27Z" />
        <path d="M24 19C29 19 32 22 32 26.500C32 31.5 29 34.5 24 34.500C19 34.5 16 31.5 16 26.500C16 22 19 19 24 19Z" />
        <path d="M24 26.500v.01" strokeWidth={8} />
        <path d="M8 15L5 10.500M16 10L14.5 5M24 8.500V3.500M32 10L33.5 5M40 15L43 10.5" />
      </>
    ),
  },
  {
    de: "Teetasse",
    en: "Teacup",
    art: (
      <>
        <path d="M6 18C15 16 27 16 36 18C36 27 34 34 29.5 38.500C24 41 17.5 41 12.5 38.500C8 34 6 27 6 18Z" />
        <path d="M36 21C41 19 45 22 44 26.500C43 31 38 33 33.5 32.5" />
        <path d="M15 11.500C12.5 9 17.5 7 15 4M23 11.500C20.5 9 25.5 7 23 4" />
        <Eyes x={21} y={25} />
        <path d="M18.5 31C20 33 22.5 33 24 31M8 43.500C16 45 27 45 35 43.5" />
      </>
    ),
  },
  {
    de: "Kerze",
    en: "Candle",
    art: (
      <>
        <path d="M24 3.500C28 8 29.5 10.5 28 13.500C26.5 16 21.5 16 20 13.500C18.5 10.5 21 8 24 3.500ZM24 13V19.5" />
        <path d="M14.5 21C17.5 18.5 30.5 18.5 33.5 21C34 27 33.5 33 34 39.500H14C14.5 33 14 27 14.5 21Z" />
        <path d="M29.5 20C29 24 32 24 31.5 28" />
        <Eyes gap={4} x={22.5} y={28} />
        <path d="M20.5 33C22 34.5 23.5 34.5 25 33M7 40C16 38.5 32 38.5 41 40C39 45 9 45 7 40Z" />
      </>
    ),
  },
  {
    de: "Rabe",
    en: "Raven",
    art: (
      <>
        <path d="M31 15C31 9 26 5 20.5 6C14 7 11.5 12 12 18C12.5 25 7 31 4.5 38C12 38 15 36.5 18 38.500C27 41.5 37 35 36.5 25C36.5 21 34 18 31 15Z" />
        <path d="M30.5 13C35 12.5 40 14 43.5 17.500C39 18.5 35 18.5 32 17M19 39V44.500M26 39V44.500M15.5 44.500H29" />
        <path d="M23.5 13v.01" strokeWidth={4.6} />
        <path d="M16.5 24C19 30.5 25 32 30.5 28" />
      </>
    ),
  },
  {
    de: "Stern",
    en: "Star",
    art: (
      <>
        <path d="M24 4C26.5 9 28 13 30 16.500C34.5 17 39 17 44.5 18C41 22 37.5 25 34.5 28.500C35.5 33 37 37.5 37.5 43C32.5 41 28.5 38.5 24 36.500C19.5 38.5 15.5 41 10.5 43C11 37.5 12.5 33 13.5 28.500C10.5 25 7 22 3.5 18C9 17 13.5 17 18 16.500C20 13 21.5 9 24 4Z" />
        <Eyes gap={4.5} y={22.5} />
        <path d="M21 28C23 30 25 30 27 28" />
      </>
    ),
  },
];

export const faceName = (avatar: number, locale: "de" | "en") =>
  (FACES[avatar] ?? FACES[0])[locale];

/** Someone's face, in their color. Decoration – the name stands beside it. */
export const Avatar = ({
  avatar,
  color,
  className,
}: {
  avatar: number;
  /** Their marker's number; without, the text's color. */
  color?: number;
  className?: string;
}) => (
  <svg
    aria-hidden="true"
    className={cn(
      "h-8 w-8 shrink-0 transition-[stroke] duration-300",
      className
    )}
    fill="none"
    stroke={color === undefined ? "currentColor" : markerOf(color)}
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={2.6}
    viewBox="0 0 48 48"
  >
    {(FACES[avatar % AVATARS] ?? FACES[0]).art}
  </svg>
);
