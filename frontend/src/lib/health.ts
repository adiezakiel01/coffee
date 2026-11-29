const API_URL = process.env.NEXT_PUBLIC_API_URL;
const TIMEOUT_MS = 8000;

export const MAX_ATTEMPTS = 5;
export const BASE_DELAY_MS = 2000;
export const MAX_DELAY_MS = 30000;

export function nextDelay(attempt: number): number {
  const base = Math.min(BASE_DELAY_MS * 2 ** attempt, MAX_DELAY_MS);
  const jitter = base * 0.2 * (Math.random() * 2 - 1);
  return Math.round(base + jitter);
}

export async function checkStatus(signal?: AbortSignal): Promise<boolean> {
  const controller = new AbortController();
  const abort = () => controller.abort();

  if (signal?.aborted) controller.abort();
  signal?.addEventListener("abort", abort, { once: true });
  const timeout = setTimeout(abort, TIMEOUT_MS);

  try {
    const res = await fetch(`${API_URL}/status`, {
      cache: "no-store",
      signal: controller.signal,
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", abort);
  }
}
