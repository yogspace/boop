import type { RoomInfo } from "@/features/rooms/protocol";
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
  leave,
  play,
  remove,
  viewOf,
} from "@/features/rooms/server/store";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ code: string }> };

// Asking for codes, so nobody can try them all – per address. Playing – per
// member, generous: a drawing is sent along as it grows.
const tooManyLooks = rateLimit({ limit: 40, windowMs: 60 * 1000 });
const tooManyMoves = rateLimit({ limit: 240, windowMs: 60 * 1000 });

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
    if (body.do === "join" && tooManyLooks(clientIp(request))) {
      throw new RoomError("tooMany", 429);
    }
    const { room, seat } = roomFor(request, (await params).code);
    if (body.do === "join") {
      const own = seat ?? join(room, body.name);
      return answer(viewOf(room, own.id), cookieFor(room.code, own));
    }
    if (!seat) throw new RoomError("out", 401);
    if (tooManyMoves(seat.id)) throw new RoomError("tooMany", 429);
    switch (body.do) {
      case "leave":
        await leave(room, seat);
        return answer({ ok: true }, cookieFor(room.code, null));
      case "remove":
        await remove(room, seat, body.id);
        return answer({ ok: true });
      case "play":
        await play(room, seat, body.action);
        return answer({ ok: true });
      default:
        throw new RoomError("unknown");
    }
  });
