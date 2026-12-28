"use client";

import { type FormEvent, type ReactNode, useEffect, useState } from "react";
import { Cross, Leave, Star } from "@/components/doodles";
import { Button, Card, Field, Notice } from "@/components/ui";
import { trackEvent } from "@/features/analytics/client";
import type { GameSlug } from "@/features/games/list";
import type { Locale } from "@/i18n/config";
import { dictionaryOf } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { CODE_PARAM } from "../code";
import { myLooks } from "../me";
import { NAME_LENGTH, type RoomView } from "../protocol";
import { Avatar } from "./avatar";
import { CodeForm, errorText } from "./code-form";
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
    <Card className="mx-auto flex max-w-md flex-col gap-5">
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
    <Card className="mx-auto max-w-md">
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
  const isHost = view.host === view.you;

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
      className="mb-8 flex flex-wrap items-center gap-x-5 gap-y-4"
    >
      <span className="flex items-center gap-2.5 sm:gap-3">
        <span className="scribble scribble-ink flex items-baseline gap-2 rounded-2xl px-3.5 py-1.5 sm:px-4">
          <abbr
            className="font-bold text-xs no-underline opacity-70"
            title={t.code}
          >
            {t.codeShort}
          </abbr>
          <span className="font-black text-xl tracking-[0.12em] sm:tracking-[0.18em]">
            {view.code}
          </span>
        </span>
        <Button onClick={share} size="sm" variant="plain">
          {copied ? t.copied : t.share}
        </Button>
      </span>
      <ul className="flex flex-1 flex-wrap items-center gap-x-4 gap-y-2 max-md:order-last max-md:basis-full">
        {view.members.map((member) => (
          <li
            className={cn(
              "flex items-center gap-1.5 font-bold text-sm",
              !member.online && "opacity-45"
            )}
            key={member.id}
            title={member.online ? undefined : t.away}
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
                className="-m-1 p-1 text-muted hover:text-ink"
                onClick={() => {
                  if (window.confirm(t.removeSure(member.name))) {
                    room.remove(member.id);
                  }
                }}
                type="button"
              >
                <Cross className="h-3.5 w-3.5" />
              </button>
            )}
          </li>
        ))}
      </ul>
      <Button
        className="ml-auto text-danger max-sm:px-2"
        onClick={() => {
          if (window.confirm(t.leaveSure)) room.leave();
        }}
        size="sm"
        variant="ghost"
      >
        <Leave className="h-5 w-5" />
        {t.leave}
      </Button>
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
