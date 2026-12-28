/**
 * The markers to pick from – each only once in a team. The players' ink is
 * the only color in Boop; every one is dark enough to read as a line on
 * white. More of them than people in a team, so there is always a choice.
 * A color is its place in this list: only ever add at the end.
 */
export const MARKERS = [
  "#e5484d",
  "#2f6fed",
  "#12a150",
  "#e07a00",
  "#8e4ec6",
  "#0f8b8d",
  "#d6409f",
  "#8d6e4f",
  "#6a9a00",
  "#27348b",
  "#b58900",
  "#141414",
] as const;

export const markerOf = (color: number) => MARKERS[color] ?? MARKERS[0];

export const isColor = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) in MARKERS;
