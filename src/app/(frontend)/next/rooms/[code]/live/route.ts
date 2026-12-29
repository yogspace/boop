import { RoomError } from "@/features/rooms/server/game";
import { guarded, roomFor } from "@/features/rooms/server/http";
import { listen } from "@/features/rooms/server/store";
import { isLocale } from "@/i18n/config";

export const dynamic = "force-dynamic";

/** Proxies drop quiet connections – a comment now and then keeps it open. */
const PING_MS = 25_000;

/**
 * GET /next/rooms/:code/live?locale=de – the room as this member sees it, at once and
 * after every change (Server-Sent Events: `room`, or `gone`; `point`, where the others
 * point; `chat`, lines of the team's chat; and `pass`, something small of the
 * game's). The open connection is also what makes a member “online”.
 */
export const GET = (
  request: Request,
  { params }: { params: Promise<{ code: string }> }
) =>
  guarded(async () => {
    const { room, seat } = roomFor(request, (await params).code);
    if (!seat) throw new RoomError("out", 401);
    if (seat.sends.size >= 5) throw new RoomError("tooMany", 429);

    const asked = new URL(request.url).searchParams.get("locale");
    const locale = isLocale(asked) ? asked : seat.locale;
    const encoder = new TextEncoder();
    let stop = () => {};
    const stream = new ReadableStream({
      start(controller) {
        const write = (text: string) => {
          try {
            controller.enqueue(encoder.encode(text));
          } catch {
            stop();
          }
        };
        const ping = setInterval(() => write(": ping\n\n"), PING_MS);
        const unlisten = listen(room, seat, locale, (event, data) =>
          write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
        );
        stop = () => {
          stop = () => {};
          clearInterval(ping);
          unlisten();
        };
        request.signal.addEventListener("abort", () => stop());
      },
      cancel() {
        stop();
      },
    });
    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  });
