const TOKEN_KEY = "owner-token";
const VIEW_KEY = "access-view";

export const AUTH_EXPIRED_EVENT = "auth:expired";
export const AUTH_REQUIRED_EVENT = "auth:required";

function inBrowser(): boolean {
  return typeof window !== "undefined";
}

export function getToken(): string | null {
  if (!inBrowser()) return null;
  try {
    return sessionStorage.getItem(TOKEN_KEY) ?? localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string, remember: boolean): void {
  clearToken();
  try {
    (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
  } catch {}
}

export function clearToken(): void {
  if (!inBrowser()) return;
  try {
    sessionStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_KEY);
  } catch {}
}

export function getViewChoice(): boolean {
  if (!inBrowser()) return false;
  try {
    return sessionStorage.getItem(VIEW_KEY) === "1";
  } catch {
    return false;
  }
}

export function setViewChoice(on: boolean): void {
  if (!inBrowser()) return;
  try {
    if (on) sessionStorage.setItem(VIEW_KEY, "1");
    else sessionStorage.removeItem(VIEW_KEY);
  } catch {}
}
