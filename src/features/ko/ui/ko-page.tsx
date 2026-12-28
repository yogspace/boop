"use client";

import { RoomPage } from "@/features/rooms/ui/room-page";
import type { Locale } from "@/i18n/config";
import { dictionaryOf } from "@/i18n/dictionaries";
import type { KoView } from "../protocol";
import { DrawScreen } from "./draw-screen";
import { EndScreen } from "./end-screen";
import { GuessScreen } from "./guess-screen";
import { Lobby } from "./lobby";
import { ReadyScreen } from "./ready-screen";
import type { ScreenProps } from "./screen";

const Screen = (props: ScreenProps) => {
  const { state } = props.view;
  switch (state.phase) {
    case "lobby":
      return <Lobby {...props} />;
    case "ready":
      return <ReadyScreen {...props} />;
    case "draw":
      return <DrawScreen {...props} />;
    case "guess":
    case "reveal":
      return <GuessScreen {...props} />;
    default:
      return <EndScreen {...props} />;
  }
};

/** Kritzel-Omen, from getting a team together to the last word. */
export const KoPage = ({ locale }: { locale: Locale }) => {
  const t = dictionaryOf(locale);
  return (
    <RoomPage<KoView>
      game="ko"
      intro={
        <header className="mb-10 text-center">
          <h1 className="text-balance text-4xl sm:text-6xl">
            {t.games.ko.name}
          </h1>
          <p className="mt-3 text-balance text-lg text-muted">
            {t.games.ko.tagline}
          </p>
        </header>
      }
      locale={locale}
    >
      {(view, room) => <Screen locale={locale} room={room} view={view} />}
    </RoomPage>
  );
};
