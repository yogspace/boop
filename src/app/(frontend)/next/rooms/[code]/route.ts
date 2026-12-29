import { isIn, type RoomInfo } from "@/features/rooms/protocol";
import { RoomError } from "@/features/rooms/server/game";
import {
  answer,
  cookieFor,
  guarded,
  readJson,
  roomFor,
} from "@/features/rooms/server/http";
import {
  isFull,
  join,
  knock,
  leave,
  look,
  play,
  point,
  remove,
  say,
  viewOf,
} from "@/features/rooms/server/store";
import { DEFAULT_LOCALE, isLocale } from "@/i18n/config";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ code: string }> };

// Asking for codes, so nobody can try them all – per address. Playing – per
// member, generous: what is painted in the lobby goes out several times a second.
const tooManyLooks = rateLimit({ limit: 60, windowMs: 60 * 1000 });
const tooManyMoves = rateLimit({ limit: 600, windowMs: 60 * 1000 });
// Pointers come all the time, about 14 a second.
const tooManyPoints = rateLimit({ limit: 1000, windowMs: 60 * 1000 });
// Quick chatter is fine, flooding isn't.
const tooManyLines = rateLimit({ limit: 20, windowMs: 30 * 1000 });

/** Is there such a room, and is this browser in it? */
export const GET = (request: Request, { params }: Props) =>
  guarded(async () => {
    if (tooManyLooks(clientIp(request))) throw new RoomError("tooMany", 429);
    const { room, seat } = roomFor(request, (await params).code);
    return answer({
      game: room.game,
      full: isFull(room),
      view: seat && viewOf(room, seat.id),
    } satisfies RoomInfo);
  });

/** Joining, leaving, playing (`RoomRequest`). */
export const POST = (request: Request, { params }: Props) =>
  guarded(async () => {
    const body = await readJson(request);
    const comes = body.do === "knock" || body.do === "join";
    if (comes && tooManyLooks(clientIp(request))) {
      throw new RoomError("tooMany", 429);
    }
    const { room, seat } = roomFor(request, (await params).code);
    if (comes) {
      const locale = isLocale(body.locale) ? body.locale : DEFAULT_LOCALE;
      let own = seat ?? null;
      if (body.do === "knock") own ??= knock(room, body, locale);
      else if (!own || !isIn(own)) own = join(room, body, locale, own);
      return answer(viewOf(room, own.id), cookieFor(room.code, own));
    }
    if (!seat) throw new RoomError("out", 401);
    // Without a name one may only look on – or go.
    if (!isIn(seat) && body.do !== "leave") throw new RoomError("name", 403);
    if (body.do === "point") {
      if (tooManyPoints(seat.id)) throw new RoomError("tooMany", 429);
      point(room, seat, body.point);
      return answer({ ok: true });
    }
    if (tooManyMoves(seat.id)) throw new RoomError("tooMany", 429);
    switch (body.do) {
      case "leave":
        await leave(room, seat);
        return answer({ ok: true }, cookieFor(room.code, null));
      case "look":
        await look(room, seat, body);
        return answer({ ok: true });
      case "remove":
        await remove(room, seat, body.id);
        return answer({ ok: true });
      case "say":
        if (tooManyLines(seat.id)) throw new RoomError("tooMany", 429);
        say(room, seat, body.text);
        return answer({ ok: true });
      case "play":
        await play(room, seat, body.action);
        return answer({ ok: true });
      default:
        throw new RoomError("unknown");
    }
  });
