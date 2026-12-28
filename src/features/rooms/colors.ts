/**
 * The markers – one per member, in the order they join. The players' ink is
 * the only color in Boop; each is dark enough to read as a line on white.
 */
export const MARKERS = [
  "#e5484d",
  "#2f6fed",
  "#12a150",
  "#e07a00",
  "#8e4ec6",
  "#0797b9",
  "#d6409f",
  "#8d6e4f",
] as const;

export const markerOf = (color: number) => MARKERS[color % MARKERS.length];
