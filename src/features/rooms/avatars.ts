/**
 * The faces to pick from, by number (ui/avatar.tsx draws them). Client-safe.
 * Only ever add at the end – people's cookies name them by their place.
 */
export const AVATARS = 12;

export const isAvatar = (value: unknown): value is number =>
  Number.isInteger(value) &&
  (value as number) >= 0 &&
  (value as number) < AVATARS;
