import type { AdminViewServerProps } from "payload";
import { isAdmin } from "@/access";
import { LOCALES } from "@/i18n/config";
import { Decide } from "./decide";

/** Words without a name in some language, as a list in the admin. */
const UNTRANSLATED = `/admin/collections/words?${LOCALES.map(
  (locale, i) => `where[or][${i}][and][0][${locale}][exists]=false`
).join("&")}`;

/**
 * On the dashboard: the words waiting for a yes or no, and how many still
 * lack a language – if there are any.
 */
export const WordInbox = async ({ payload, user }: AdminViewServerProps) => {
  if (!isAdmin({ user: user ?? null })) return null;
  const [{ docs, totalDocs }, { totalDocs: untranslated }] = await Promise.all([
    payload.find({
      collection: "word-suggestions",
      where: { status: { equals: "open" } },
      sort: "-votes",
      limit: 10,
      depth: 0,
      overrideAccess: true,
    }),
    payload.count({
      collection: "words",
      where: { or: LOCALES.map((locale) => ({ [locale]: { exists: false } })) },
      overrideAccess: true,
    }),
  ]);
  if (!totalDocs && !untranslated) return null;
  return (
    <section
      style={{
        background: "var(--theme-elevation-50)",
        border: "1px solid var(--theme-elevation-100)",
        borderRadius: "var(--style-radius-m)",
        marginBottom: "2rem",
        padding: "1.5rem 1.75rem",
      }}
    >
      <h3 style={{ margin: "0 0 1rem" }}>
        Suggested words{" "}
        <a href="/admin/collections/word-suggestions">({totalDocs})</a>
      </h3>
      <ul style={{ display: "grid", gap: 12, listStyle: "none", padding: 0 }}>
        {docs.map((doc) => (
          <li
            key={doc.id}
            style={{
              alignItems: "center",
              display: "flex",
              flexWrap: "wrap",
              gap: "8px 20px",
              justifyContent: "space-between",
            }}
          >
            <span>
              <strong>{doc.word}</strong>{" "}
              <span style={{ color: "var(--theme-elevation-650)" }}>
                {doc.locale.toUpperCase()} · {doc.votes}{" "}
                {doc.votes === 1 ? "vote" : "votes"}
              </span>
            </span>
            <Decide id={doc.id} locale={doc.locale} word={doc.word} />
          </li>
        ))}
      </ul>
      {untranslated > 0 && (
        <p style={{ margin: docs.length ? "1rem 0 0" : 0 }}>
          <a href={UNTRANSLATED}>
            {untranslated} {untranslated === 1 ? "word lacks" : "words lack"} a
            language
          </a>
        </p>
      )}
    </section>
  );
};
