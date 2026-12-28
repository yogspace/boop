"use client";

import { type FormEvent, type ReactNode, useState } from "react";
import { Button, FIELD_BOX, FIELD_INPUT, Notice } from "@/components/ui";
import type { Locale } from "@/i18n/config";
import { dictionaryOf } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { CODE_LENGTH, cleanCode, isCode } from "../code";

/** What went wrong, in words. */
export const errorText = (locale: Locale, error: string) => {
  const { errors } = dictionaryOf(locale).rooms;
  return errors[error as keyof typeof errors] ?? errors.failed;
};

/**
 * A field for a team code and its button. A whole invitation link pasted
 * into it gives its code.
 */
export const CodeForm = ({
  locale,
  label,
  onCode,
  children,
  className,
}: {
  locale: Locale;
  label: string;
  /** Resolves to what went wrong, or null. */
  onCode: (code: string) => Promise<string | null>;
  /** More fields, before the code. */
  children?: ReactNode;
  className?: string;
}) => {
  const t = dictionaryOf(locale).rooms;
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!isCode(code)) {
      setError(code.length === CODE_LENGTH ? "gone" : "code");
      return;
    }
    setBusy(true);
    setError(await onCode(code));
    setBusy(false);
  };

  return (
    <form className={cn("flex flex-col gap-4", className)} onSubmit={submit}>
      {children}
      <div className="flex flex-wrap items-stretch gap-3">
        <span className={cn(FIELD_BOX, "min-w-36 flex-1")}>
          <input
            aria-label={t.code}
            autoCapitalize="characters"
            autoComplete="off"
            className={cn(
              FIELD_INPUT,
              "font-black uppercase tracking-[0.2em] placeholder:font-medium placeholder:normal-case placeholder:tracking-normal"
            )}
            onChange={(event) => {
              const typed = event.target.value;
              setError(null);
              setCode(cleanCode(typed.match(/[?&]tc=([a-z]+)/i)?.[1] ?? typed));
            }}
            placeholder={t.code}
            spellCheck={false}
            value={code}
          />
        </span>
        <Button disabled={busy} type="submit">
          {label}
        </Button>
      </div>
      {error && <Notice tone="error">{errorText(locale, error)}</Notice>}
    </form>
  );
};
