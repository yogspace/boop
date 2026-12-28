"use client";

import { Button, toast, useDocumentInfo, useFormFields } from "@payloadcms/ui";
import { useRouter } from "next/navigation";
import type { DefaultCellComponentProps } from "payload";
import { useState } from "react";
import { LOCALE_NAMES, LOCALES, type Locale } from "@/i18n/config";
import type { Difficulty, Word } from "../word";

const FIELD = {
  background: "var(--theme-input-bg)",
  border: "1px solid var(--theme-elevation-150)",
  borderRadius: "var(--style-radius-s)",
  color: "var(--theme-elevation-800)",
  font: "inherit",
  padding: "4px 10px",
} as const;

/**
 * A suggested word's yes or no (collections.ts, `decide`). It came in one
 * language: a field for each other one goes along with “Add” – left empty,
 * it can be filled in under Words later.
 * And how hard it is to draw.
 */
export const Decide = ({
  id,
  word,
  locale,
  onDone,
}: {
  id: string | number;
  word: string;
  locale: Locale;
  onDone?: () => void;
}) => {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [names, setNames] = useState<Word>({});

  const decide = async (what: "accept" | "discard") => {
    setBusy(true);
    try {
      const response = await fetch(`/api/word-suggestions/${id}/${what}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(names),
      });
      if (!response.ok) {
        const { error } = (await response.json()) as { error?: string };
        throw new Error(error ?? response.statusText);
      }
      toast.success(
        what === "accept" ? `“${word}” is in the game.` : `“${word}” discarded.`
      );
      if (onDone) onDone();
      else router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "That failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      style={{
        alignItems: "center",
        display: "flex",
        flexWrap: "wrap",
        gap: 8,
      }}
    >
      {LOCALES.filter((other) => other !== locale).map((other) => (
        <input
          aria-label={`“${word}” in ${LOCALE_NAMES[other]}`}
          disabled={busy}
          key={other}
          maxLength={24}
          onChange={(event) =>
            setNames((now) => ({ ...now, [other]: event.target.value }))
          }
          placeholder={`${LOCALE_NAMES[other]} …`}
          style={{ ...FIELD, width: 160 }}
          type="text"
          value={names[other] ?? ""}
        />
      ))}
      <select
        aria-label={`How hard “${word}” is`}
        disabled={busy}
        onChange={(event) =>
          setNames((now) => ({
            ...now,
            difficulty: event.target.value as Difficulty,
          }))
        }
        style={FIELD}
        value={names.difficulty ?? "normal"}
      >
        <option value="normal">Normal</option>
        <option value="hard">Hard</option>
      </select>
      <Button
        buttonStyle="primary"
        disabled={busy}
        margin={false}
        onClick={() => decide("accept")}
        size="small"
        type="button"
      >
        Add
      </Button>
      <Button
        buttonStyle="secondary"
        disabled={busy}
        margin={false}
        onClick={() => decide("discard")}
        size="small"
        type="button"
      >
        Discard
      </Button>
    </div>
  );
};

/** In the list. A discarded one can still be added. */
export const DecideCell = ({ rowData }: DefaultCellComponentProps) =>
  rowData?.id ? (
    <Decide id={rowData.id} locale={rowData.locale} word={rowData.word} />
  ) : null;

/** On the suggestion's own page. */
export const DecideField = () => {
  const { id } = useDocumentInfo();
  const router = useRouter();
  const word = useFormFields(([fields]) => fields.word?.value);
  const locale = useFormFields(([fields]) => fields.locale?.value);
  return id && locale ? (
    <div style={{ marginBottom: 24 }}>
      <Decide
        id={id}
        locale={locale as Locale}
        onDone={() => router.push("/admin/collections/word-suggestions")}
        word={String(word ?? "")}
      />
    </div>
  ) : null;
};
