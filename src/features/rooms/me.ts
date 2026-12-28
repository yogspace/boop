import { isAvatar } from "./avatars";
import { isColor } from "./colors";
import { cleanName, type Looks } from "./protocol";

/**
 * How someone looked last – name, face, color – in a cookie of Boop's, so
 * the next team and the next game start with it. Browser only; the server
 * is told when joining and never reads the cookie itself.
 */
const COOKIE = "boop-me";
const YEAR = 365 * 24 * 60 * 60;

/** What the cookie holds, checked – anyone can write into their own. */
export const readLooks = (cookies: string): Partial<Looks> => {
  const value = cookies
    .split(/;\s*/)
    .find((part) => part.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1);
  if (!value) return {};
  try {
    const { name, avatar, color } = JSON.parse(decodeURIComponent(value)) ?? {};
    return {
      ...(cleanName(name) && { name: cleanName(name) }),
      ...(isAvatar(avatar) && { avatar }),
      ...(isColor(color) && { color }),
    };
  } catch {
    return {};
  }
};

export const myLooks = () => readLooks(document.cookie);

export const keepLooks = (looks: Partial<Looks>) => {
  const { name, avatar, color } = { ...myLooks(), ...looks };
  const value = encodeURIComponent(JSON.stringify({ name, avatar, color }));
  // biome-ignore lint/suspicious/noDocumentCookie: Safari has no cookieStore on older iPhones
  document.cookie = `${COOKIE}=${value}; Path=/; Max-Age=${YEAR}; SameSite=Lax${
    window.location.protocol === "https:" ? "; Secure" : ""
  }`;
};
