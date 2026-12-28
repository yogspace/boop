import { RULES } from "@/features/games/registry";
import { cleanName } from "@/features/rooms/protocol";
import { RoomError } from "@/features/rooms/server/game";
import {
  answer,
  cookieFor,
  guarded,
  readJson,
} from "@/features/rooms/server/http";
import { createRoom, join, viewOf } from "@/features/rooms/server/store";
import { DEFAULT_LOCALE, isLocale } from "@/i18n/config";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const tooMany = rateLimit({ limit: 12, windowMs: 10 * 60 * 1000 });

/** POST /next/rooms { game, locale, name, avatar, color } – opens a room and sits down. */
export const POST = (request: Request) =>
  guarded(async () => {
    const { game, locale, ...asked } = await readJson(request);
    // Before the room is made: a nameless one would stay behind empty.
    if (!cleanName(asked.name)) throw new RoomError("name");
    if (tooMany(clientIp(request))) throw new RoomError("tooMany", 429);
    const room = createRoom(game, RULES);
    const seat = join(room, asked, isLocale(locale) ? locale : DEFAULT_LOCALE);
    return answer(viewOf(room, seat.id), cookieFor(room.code, seat));
  });
