import { serverUrl } from "@/lib/server-url";
import { cleanCode } from "../code";
import type { Trouble } from "../protocol";
import { RoomError } from "./game";
import { findRoom, seatOf } from "./store";

/** What the room routes (src/app/(frontend)/next/rooms) share. */

/** A drawing is the biggest thing anyone sends – a few kilobytes. */
const BODY_LIMIT = 32_000;

const COOKIE = "boop-room";

/**
 * Who this browser is in one room: a random id and secret, only sent to that
 * room's own addresses, out of reach for scripts, gone after a day.
 */
export const cookieFor = (
  code: string,
  seat: { id: string; secret: string } | null
) =>
  [
    `${COOKIE}=${seat ? `${seat.id}.${seat.secret}` : ""}`,
    `Path=/next/rooms/${code}`,
    `Max-Age=${seat ? 24 * 60 * 60 : 0}`,
    "HttpOnly",
    "SameSite=Strict",
    ...(serverUrl().startsWith("https:") ? ["Secure"] : []),
  ].join("; ");

const cookieOf = (request: Request) =>
  request.headers
    .get("cookie")
    ?.split(/;\s*/)
    .find((part) => part.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1);

/** The room of an address, and who is asking (null: not in it). */
export const roomFor = (request: Request, code: string) => {
  const room = findRoom(cleanCode(code));
  if (!room) throw new RoomError("gone", 404);
  return { room, seat: seatOf(room, cookieOf(request)) };
};

/**
 * The body as an object. Only as JSON: a form on another site can't send
 * that without asking first.
 */
export const readJson = async (
  request: Request
): Promise<Record<string, unknown>> => {
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    throw new RoomError("unknown", 415);
  }
  if (Number(request.headers.get("content-length") ?? 0) > BODY_LIMIT) {
    throw new RoomError("unknown", 413);
  }
  const text = await request.text();
  if (text.length > BODY_LIMIT) throw new RoomError("unknown", 413);
  try {
    const body: unknown = JSON.parse(text);
    if (body && typeof body === "object" && !Array.isArray(body)) {
      return body as Record<string, unknown>;
    }
  } catch {
    // Said below.
  }
  throw new RoomError("unknown");
};

export const answer = (body: unknown, cookie?: string) =>
  Response.json(body, {
    headers: {
      "Cache-Control": "no-store",
      ...(cookie && { "Set-Cookie": cookie }),
    },
  });

/** Runs a route; what is refused becomes `{ error }` with its status. */
export const guarded = async (run: () => Promise<Response>) => {
  try {
    return await run();
  } catch (error) {
    if (!(error instanceof RoomError)) console.error("[rooms]", error);
    const refused =
      error instanceof RoomError ? error : new RoomError("failed", 500);
    return Response.json({ error: refused.reason } satisfies Trouble, {
      status: refused.status,
      headers: { "Cache-Control": "no-store" },
    });
  }
};
