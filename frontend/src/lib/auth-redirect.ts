export const AUTH_RETURN_TO_KEY = "bookstore-auth-return-to";

export function getSafeReturnPath(value: string | null, origin: string) {
  if (!value) return "/";

  try {
    const target = new URL(value, origin);
    if (target.origin !== origin) return "/";
    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return "/";
  }
}
