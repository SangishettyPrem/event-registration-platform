const SESSION_COOKIE_NAME = "has_session";

const SEVEN_DAYS_IN_SECONDS = 60 * 60 * 24 * 7;

export function setSessionCookie(): void {
  if (typeof document === "undefined") return;
  document.cookie = `${SESSION_COOKIE_NAME}=true; path=/; max-age=${SEVEN_DAYS_IN_SECONDS}; SameSite=Lax`;
}

export function clearSessionCookie(): void {
  if (typeof document === "undefined") return;
  document.cookie = `${SESSION_COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
}

export function hasSessionCookie(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie
    .split("; ")
    .some((row) => row.startsWith(`${SESSION_COOKIE_NAME}=true`));
}