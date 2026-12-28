"use client";

import { AnimatePresence, m } from "motion/react";
import { useEffect, useRef } from "react";
import { SPRING } from "@/components/motion";
import { trackEvent } from "@/features/analytics/client";
import { Pointers } from "@/features/rooms/ui/pointers";
import { RoomPage } from "@/features/rooms/ui/room-page";
import type { Locale } from "@/i18n/config";
import { dictionaryOf } from "@/i18n/dictionaries";
import type { KoView } from "../protocol";
import { DrawScreen } from "./draw-screen";
import { EndScreen } from "./end-screen";
import { GuessScreen } from "./guess-screen";
import { Lobby } from "./lobby";
import { Pace } from "./pace";
import { ReadyScreen } from "./ready-screen";
import type { ScreenProps } from "./screen";

/** Phases on one page: they pass into each other without a change of scene. */
const SCENE: Partial<Record<KoView["phase"], string>> = {
  guess: "table",
  reveal: "table",
  suggest: "end",
  vote: "end",
  end: "end",
};
/** A sheet is lifted off quicker than the next one lies down. */
const LIFT = { duration: 0.16, ease: "easeIn" } as const;

const Phase = (props: ScreenProps) => {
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

const Screen = (props: ScreenProps) => {
  const { host, you, state } = props.view;
  const { phase } = state;
  // Whoever moves on, or nobody: the clock does, too. Counted once – by the
  // host's browser.
  const before = useRef(phase);
  useEffect(() => {
    if (before.current === "reveal" && phase === "suggest" && host === you) {
      trackEvent("game-finished");
    }
    before.current = phase;
  }, [phase, host, you]);
  return (
    <>
      {!["lobby", "ready", "end"].includes(phase) && <Pace {...props} />}
      <AnimatePresence initial={false} mode="wait">
        <m.div
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          exit={{ opacity: 0, y: -24, rotate: -1, transition: LIFT }}
          initial={{ opacity: 0, y: 44, rotate: 1.2 }}
          key={SCENE[phase] ?? phase}
          transition={SPRING.soft}
        >
          {phase === "draw" ? (
            // Everyone for themselves: a pointer would give the word away.
            <Phase {...props} />
          ) : (
            <Pointers lead={state.turn?.id} room={props.room} view={props.view}>
              <Phase {...props} />
            </Pointers>
          )}
        </m.div>
      </AnimatePresence>
    </>
  );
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
