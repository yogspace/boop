"use client";

import { type FormEvent, type ReactNode, useEffect, useState } from "react";
import { Button, Card, Field, Notice } from "@/components/ui";
import { trackEvent } from "@/features/analytics/client";
import type { GameSlug } from "@/features/games/list";
import type { Locale } from "@/i18n/config";
import { dictionaryOf } from "@/i18n/dictionaries";
import { myLooks } from "../me";
import { NAME_LENGTH, type RoomView } from "../protocol";
import { CodeForm, errorText } from "./code-form";
import { GameBar, TeamBar } from "./team-bar";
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

/**
 * The frame of every game's page: getting into a team, and then the team on
 * top – in the game only a line – and the game below. The game only draws `children` from the room's
 * view and sends its moves with `play`.
 */
export const RoomPage = <State,>({
  game,
  locale,
  intro,
  status,
  children,
}: {
  game: GameSlug;
  locale: Locale;
  /** Shown while choosing a team. */
  intro: ReactNode;
  /** During the game, small on top: how far it is. */
  status?: (view: RoomView<State>) => ReactNode;
  children: (view: RoomView<State>, room: Room<State>) => ReactNode;
}) => {
  const room = useRoom<State>(game, locale);
  const t = dictionaryOf(locale);

  if (room.status === "in" && room.view) {
    const bar = { locale, room, title: t.games[game].name };
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-4 sm:px-6">
        {room.view.loose ? (
          <TeamBar {...bar} view={room.view} />
        ) : (
          <GameBar {...bar} view={room.view}>
            {status?.(room.view)}
          </GameBar>
        )}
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
