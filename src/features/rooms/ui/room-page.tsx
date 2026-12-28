"use client";

import { AnimatePresence, m } from "motion/react";
import { type FormEvent, type ReactNode, useEffect, useState } from "react";
import { Cross, Star } from "@/components/doodles";
import { SPRING } from "@/components/motion";
import { Button, Card, Field, Notice } from "@/components/ui";
import { trackEvent } from "@/features/analytics/client";
import type { GameSlug } from "@/features/games/list";
import type { Locale } from "@/i18n/config";
import { dictionaryOf } from "@/i18n/dictionaries";
import { CODE_PARAM } from "../code";
import { markerOf } from "../colors";
import { myLooks } from "../me";
import { NAME_LENGTH, type RoomView } from "../protocol";
import { Avatar } from "./avatar";
import { CodeForm, errorText } from "./code-form";
import { LeaveButton } from "./leave";
import { type Room, useRoom } from "./use-room";

/** The name used last (me.ts) – to not type it every time. */
const useName = () => {
  const [name, setName] = useState("");
  useEffect(() => setName(myLooks().name ?? ""), []);
  return { name, setName };
};

const NameField = ({
  locale,
  name,
  onName,
}: {
  locale: Locale;
  name: string;
  onName: (name: string) => void;
}) => {
  const t = dictionaryOf(locale).rooms;
  return (
    <Field
      autoComplete="nickname"
      label={t.name}
      maxLength={NAME_LENGTH}
      onChange={(event) => onName(event.target.value)}
      placeholder={t.namePlaceholder}
      required
      value={name}
    />
  );
};

/** No code yet: one's name, and then into a team or a new one. */
const Choose = <State,>({
  locale,
  room,
}: {
  locale: Locale;
  room: Room<State>;
}) => {
  const t = dictionaryOf(locale).rooms;
  const { name, setName } = useName();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const create = async () => {
    setBusy(true);
    const trouble = await room.create(name);
    if (!trouble) trackEvent("team-opened");
    setError(trouble);
    setBusy(false);
  };

  return (
    <Card className="scribble-sun mx-auto flex max-w-md flex-col gap-5">
      <CodeForm
        label={t.join}
        locale={locale}
        onCode={async (code) => {
          setError(null);
          const trouble = await room.join(code, name);
          if (!trouble) trackEvent("team-joined");
          return trouble;
        }}
      >
        <NameField
          locale={locale}
          name={name}
          onName={(typed) => {
            setError(null);
            setName(typed);
          }}
        />
      </CodeForm>
      <p className="flex items-center gap-4 text-muted text-sm">
        <span aria-hidden="true" className="scribble-rule flex-1" />
        {t.or}
        <span aria-hidden="true" className="scribble-rule flex-1" />
      </p>
      <Button disabled={busy} onClick={create} variant="plain">
        {t.create}
      </Button>
      {error && <Notice tone="error">{errorText(locale, error)}</Notice>}
    </Card>
  );
};

/** Came with a link: only the name is missing. */
const Door = <State,>({
  locale,
  room,
}: {
  locale: Locale;
  room: Room<State>;
}) => {
  const t = dictionaryOf(locale).rooms;
  const { name, setName } = useName();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const join = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    const trouble = await room.join(room.code, name);
    if (!trouble) trackEvent("team-joined");
    setError(trouble);
    setBusy(false);
  };

  return (
    <Card className="scribble-sun mx-auto max-w-md">
      <h2 className="text-2xl">{t.doorTitle(room.code)}</h2>
      <p className="mt-1 mb-5 text-muted">{t.doorText}</p>
      <form className="flex flex-col gap-4" onSubmit={join}>
        <NameField locale={locale} name={name} onName={setName} />
        <Button disabled={busy} type="submit">
          {t.join}
        </Button>
        {error && <Notice tone="error">{errorText(locale, error)}</Notice>}
      </form>
    </Card>
  );
};

/** The team on top of the game: its code, who is in, inviting, leaving. */
const TeamBar = <State,>({
  locale,
  room,
  view,
  title,
}: {
  locale: Locale;
  room: Room<State>;
  view: RoomView<State>;
  title: string;
}) => {
  const t = dictionaryOf(locale).rooms;
  const [copied, setCopied] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);
  const isHost = view.host === view.you;

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(view.code);
      setCodeCopied(true);
      setTimeout(() => setCodeCopied(false), 2000);
    } catch {
      window.prompt(t.code, view.code);
    }
  };

  const share = async () => {
    // Without the language: everyone gets their own.
    const url = `${window.location.origin}/${view.game}?${CODE_PARAM}=${view.code}`;
    const text = t.shareText(title, view.code);
    // The system's sheet where people have it at hand – on phones.
    if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      await navigator.share({ title, text, url }).catch(() => undefined);
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt(t.share, url);
    }
  };

  return (
    <section
      aria-label={t.doorTitle(view.code)}
      className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-3 sm:mb-8 sm:gap-y-4"
    >
      <span className="flex items-center gap-2.5 sm:gap-3">
        <button
          aria-label={`${t.copyCode}: ${view.code}`}
          className="scribble scribble-ink flex flex-col items-center rounded-2xl px-4 py-1.5 transition-transform hover:-rotate-1 hover:scale-105 active:scale-95"
          onClick={copyCode}
          title={t.copyCode}
          type="button"
        >
          <span aria-live="polite" className="font-bold text-xs opacity-75">
            {codeCopied ? t.codeCopied : t.code}
          </span>
          <span className="font-black text-xl leading-6 tracking-[0.18em]">
            {view.code}
          </span>
        </button>
        <Button onClick={share} size="sm" variant="plain">
          {copied ? t.copied : t.share}
        </Button>
      </span>
      <ul className="flex flex-1 flex-wrap items-center gap-2 max-md:order-last max-md:basis-full">
        <AnimatePresence initial={false}>
          {view.members.map((member) => (
            <m.li
              animate={{ opacity: member.online ? 1 : 0.45, scale: 1 }}
              className="flex items-center gap-1.5 rounded-full py-1 pr-3 pl-1.5 font-bold text-sm"
              exit={{ opacity: 0, scale: 0.4 }}
              initial={{ opacity: 0, scale: 0.4 }}
              key={member.id}
              layout
              style={{
                background: `color-mix(in srgb, ${markerOf(member.color)} 13%, white)`,
              }}
              title={member.online ? undefined : t.away}
              transition={SPRING.bouncy}
            >
              <Avatar avatar={member.avatar} color={member.color} />
              {member.name}
              {member.id === view.you && (
                <span className="font-medium text-muted">({t.you})</span>
              )}
              {!member.online && <span className="sr-only">({t.away})</span>}
              {member.id === view.host && (
                <span title={t.host}>
                  <Star className="h-4 w-4" />
                  <span className="sr-only">({t.host})</span>
                </span>
              )}
              {isHost && member.id !== view.you && (
                <button
                  aria-label={t.remove(member.name)}
                  className="-my-1 -mr-2 flex h-8 w-8 items-center justify-center rounded-full text-danger transition-transform hover:scale-125 active:scale-90"
                  onClick={() => {
                    if (window.confirm(t.removeSure(member.name))) {
                      room.remove(member.id);
                    }
                  }}
                  type="button"
                >
                  <Cross className="h-4 w-4" />
                </button>
              )}
            </m.li>
          ))}
        </AnimatePresence>
      </ul>
      <LeaveButton className="ml-auto" locale={locale} room={room} />
    </section>
  );
};

/**
 * The frame of every game's page: getting into a team, and then the team on
 * top and the game below. The game only draws `children` from the room's
 * view and sends its moves with `play`.
 */
export const RoomPage = <State,>({
  game,
  locale,
  intro,
  children,
}: {
  game: GameSlug;
  locale: Locale;
  /** Shown while choosing a team. */
  intro: ReactNode;
  children: (view: RoomView<State>, room: Room<State>) => ReactNode;
}) => {
  const room = useRoom<State>(game, locale);
  const t = dictionaryOf(locale);

  if (room.status === "in" && room.view) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-4 sm:px-6">
        <TeamBar
          locale={locale}
          room={room}
          title={t.games[game].name}
          view={room.view}
        />
        {!room.live && (
          <div className="mb-6">
            <Notice>{t.rooms.reconnecting}</Notice>
          </div>
        )}
        {children(room.view, room)}
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
      {intro}
      {room.status === "none" && <Choose locale={locale} room={room} />}
      {room.status === "door" && <Door locale={locale} room={room} />}
      {(room.status === "loading" || room.status === "in") && (
        <p className="py-12 text-center text-muted" role="status">
          {t.rooms.loading}
        </p>
      )}
      {room.status === "lost" && (
        <div className="mx-auto flex max-w-md flex-col items-center gap-5">
          <Notice tone="error">
            {errorText(locale, room.error ?? "failed")}
          </Notice>
          {room.error === "asleep" && (
            // The code is still in the address: to the door.
            <Button onClick={() => window.location.reload()}>
              {t.rooms.comeBack}
            </Button>
          )}
          <Button
            onClick={() => window.location.assign(`/${locale}/${game}`)}
            variant="plain"
          >
            {t.rooms.startOver}
          </Button>
        </div>
      )}
    </div>
  );
};
