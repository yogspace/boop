"use client";

import { CODE_PARAM } from "@/features/rooms/code";
import { CodeForm } from "@/features/rooms/ui/code-form";
import { lookUp } from "@/features/rooms/ui/use-room";
import { useTransitionRouter } from "@/features/transitions/link";
import type { Locale } from "@/i18n/config";
import { dictionaryOf } from "@/i18n/dictionaries";

/** On the hub: a code leads to its team, whichever game it plays. */
export const JoinAny = ({ locale }: { locale: Locale }) => {
  const router = useTransitionRouter();
  return (
    <CodeForm
      label={dictionaryOf(locale).hub.join}
      locale={locale}
      onCode={async (code) => {
        const answer = await lookUp(code);
        if ("error" in answer) return answer.error;
        router.push(`/${locale}/${answer.data.game}?${CODE_PARAM}=${code}`);
        return null;
      }}
    />
  );
};
