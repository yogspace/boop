import { useEffect, useReducer, useRef } from "react";
import { packInk, unpackInk, unpackPaint } from "../ink";
import type { KoPass } from "../protocol";
import type { ScreenProps } from "./screen";

/** One's strokes are gathered this long before they go out (ms). */
const PACE_MS = 150;

/**
 * The lobby's card, painted by everyone together: whoever comes last has the
 * piece. One's own strokes show at once; whose really was the last, the
 * server says.
 */
export const usePaint = ({
  view,
  room,
}: Pick<ScreenProps, "view" | "room">) => {
  const { paint } = view.state;
  const { you } = view;
  const color = view.members.find(({ id }) => id === you)?.color ?? 0;
  const { onPass, play } = room;
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  const shared = useRef(new Map<number, number>());
  /** The latest strokes, for a view that was sent before them. */
  const heard = useRef<KoPass[]>([]);
  /** One's own that the server hasn't answered yet, and not even has. */
  const own = useRef(new Map<number, number>());
  const fresh = useRef(new Set<number>());
  const sending = useRef(false);

  const put = useRef((pass: KoPass) => {
    for (const piece of unpackInk(pass.ink)) {
      shared.current.set(piece, pass.color);
    }
  }).current;

  useEffect(() => {
    if (!paint) return;
    shared.current = unpackPaint(paint.runs);
    heard.current = heard.current.filter((one) => one.strokes > paint.strokes);
    for (const pass of heard.current) put(pass);
    redraw();
  }, [paint, put]);

  useEffect(
    () =>
      onPass((data) => {
        const pass = data as KoPass;
        put(pass);
        heard.current = [...heard.current.slice(-60), pass];
        if (pass.by === you) {
          for (const piece of unpackInk(pass.ink)) own.current.delete(piece);
        }
        redraw();
      }),
    [onPass, put, you]
  );

  const send = async () => {
    if (sending.current) return;
    sending.current = true;
    while (fresh.current.size) {
      await new Promise((resolve) => setTimeout(resolve, PACE_MS));
      const ink = fresh.current;
      fresh.current = new Set();
      if (await play({ type: "paint", ink: packInk(ink) })) {
        // Refused: it never was there.
        for (const piece of ink) own.current.delete(piece);
        redraw();
      }
    }
    sending.current = false;
  };

  /** Each color's pieces, as they are right now. */
  const layers = new Map<number, Set<number>>();
  for (const [piece, one] of new Map([...shared.current, ...own.current])) {
    const layer = layers.get(one);
    if (layer) layer.add(piece);
    else layers.set(one, new Set([piece]));
  }

  return {
    color,
    layers,
    add: (pieces: Iterable<number>) => {
      for (const piece of pieces) {
        const now = own.current.get(piece) ?? shared.current.get(piece);
        if (now === color) continue;
        own.current.set(piece, color);
        fresh.current.add(piece);
      }
      if (!fresh.current.size) return;
      redraw();
      send();
    },
  };
};
