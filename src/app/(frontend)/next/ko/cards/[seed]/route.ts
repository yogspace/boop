import { cardOf, SEEDS } from "@/features/ko/server/cards";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const tooMany = rateLimit({ limit: 400, windowMs: 60 * 1000 });

/** GET /next/ko/cards/:seed – a card's lines. The same for good. */
export const GET = async (
  request: Request,
  { params }: { params: Promise<{ seed: string }> }
) => {
  const { seed: raw } = await params;
  const seed = Number(raw);
  if (!/^\d{1,10}$/.test(raw) || seed >= SEEDS) {
    return new Response(null, { status: 404 });
  }
  if (tooMany(clientIp(request))) return new Response(null, { status: 429 });
  return Response.json(cardOf(seed), {
    // A day, not for good: the way cards are made may change with a deploy.
    headers: { "Cache-Control": "private, max-age=86400" },
  });
};
