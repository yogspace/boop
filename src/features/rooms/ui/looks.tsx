"use client";

import { m } from "motion/react";
import { useEffect, useState } from "react";
import { SPRING } from "@/components/motion";
import { FIELD_BOX, FIELD_INPUT, Notice } from "@/components/ui";
import type { Locale } from "@/i18n/config";
import { dictionaryOf } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { AVATARS } from "../avatars";
import { MARKERS, markerOf } from "../colors";
import { type Looks, NAME_LENGTH, type RoomView } from "../protocol";
import { Avatar, faceName } from "./avatar";
import { errorText } from "./code-form";
import type { Room } from "./use-room";

/** Around what is picked; it slides over to the next one. */
const Ring = ({ id, className }: { id: string; className: string }) => (
  <m.span
    aria-hidden="true"
    className={cn(
      "scribble scribble-sm scribble-thin scribble-clear pointer-events-none absolute! inset-0",
      className
    )}
    layoutId={`looks-${id}`}
    transition={SPRING.bouncy}
  />
);

/** One's name, face and color in the team – for any game, between rounds. */
export const LooksPicker = <State,>({
  locale,
  view,
  room,
}: {
  locale: Locale;
  view: RoomView<State>;
  room: Room<State>;
}) => {
  const t = dictionaryOf(locale).rooms;
  const me = view.members.find((member) => member.id === view.you);
  const [name, setName] = useState(me?.name ?? "");
  const [error, setError] = useState<string | null>(null);
  useEffect(() => setName(me?.name ?? ""), [me?.name]);
  if (!me) return null;

  const change = async (looks: Partial<Looks>) =>
    setError(await room.look(looks));

  const rename = () => {
    if (!name.trim()) setName(me.name);
    else if (name.trim() !== me.name) change({ name });
  };

  return (
    <section className="flex flex-col gap-6">
      <h2 className="text-2xl">{t.looksTitle}</h2>
      <form
        className="flex items-center gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          rename();
        }}
      >
        <Avatar
          avatar={me.avatar}
          className="h-16 w-16 animate-boop"
          color={me.color}
          key={`${me.avatar}-${me.color}`}
        />
        <span className={cn(FIELD_BOX, "max-w-64 flex-1")}>
          <input
            aria-label={t.name}
            autoComplete="nickname"
            className={cn(FIELD_INPUT, "font-bold")}
            maxLength={NAME_LENGTH}
            onBlur={rename}
            onChange={(event) => setName(event.target.value)}
            value={name}
          />
        </span>
      </form>
      <fieldset>
        <legend className="sr-only">{t.avatar}</legend>
        <div className="grid grid-cols-6 justify-items-center gap-2">
          {Array.from({ length: AVATARS }, (_, avatar) => (
            <button
              aria-label={faceName(avatar, locale)}
              aria-pressed={avatar === me.avatar}
              className="relative flex h-13 w-13 items-center justify-center rounded-2xl transition-transform hover:scale-110 active:scale-90"
              key={avatar}
              onClick={() => change({ avatar })}
              title={faceName(avatar, locale)}
              type="button"
            >
              {avatar === me.avatar && (
                <Ring className="rounded-2xl" id="avatar" />
              )}
              <Avatar
                avatar={avatar}
                className="h-10 w-10"
                color={avatar === me.avatar ? me.color : undefined}
              />
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="sr-only">{t.color}</legend>
        <div className="grid grid-cols-6 justify-items-center gap-2 sm:grid-cols-12 sm:gap-1">
          {MARKERS.map((_, color) => {
            const own = color === me.color;
            const taken =
              !own && view.members.some((member) => member.color === color);
            return (
              <button
                aria-label={
                  taken
                    ? `${t.colorOf(color + 1)} (${t.colorTaken})`
                    : t.colorOf(color + 1)
                }
                aria-pressed={own}
                className="relative flex h-11 w-11 items-center justify-center rounded-full transition-transform hover:scale-110 disabled:pointer-events-none sm:h-9 sm:w-9"
                disabled={taken}
                key={color}
                onClick={() => change({ color })}
                title={taken ? t.colorTaken : undefined}
                type="button"
              >
                {own && <Ring className="rounded-full" id="color" />}
                <span
                  className={cn(
                    "h-7 w-7 transition-opacity duration-300 rounded-[46%_54%_52%_48%] sm:h-6 sm:w-6",
                    taken && "opacity-20"
                  )}
                  style={{ background: markerOf(color) }}
                />
              </button>
            );
          })}
        </div>
      </fieldset>
      {error && <Notice tone="error">{errorText(locale, error)}</Notice>}
    </section>
  );
};
