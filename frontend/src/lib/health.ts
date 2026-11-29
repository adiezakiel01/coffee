import { API_URL } from "./api";

const MAX_ATTEMPTS = 5;
const BASE_DELAY_MS = 100;
const MAX_DELAY_MS = 2000;
const JITTER_MS = 100;
const TIMEOUT_MS = 5000;

function jitteredDelay(baseMs: number): number {
  const jitter = Math.random() * JITTER_MS * 2 - JITTER_MS;
  return Math.min(baseMs + jitter, MAX_DELAY_MS);
}

export async function checkStatus(abortSignal?: AbortSignal): Promise<boolean> {
  let lastError: Error | null = null;
  let delay = BASE_DELAY_MS;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    if (abortSignal?.aborted) {
      return false;
    }

    try {
      const response = await fetch(`${API_URL}/status`, {
        signal: abortSignal,
        timeout: TIMEOUT_MS,
      });

      if (response.ok) {
        return true;
      }

      lastError = new Error(`Status check failed: ${response.status}`);
    } catch (error) {
      if (abortSignal?.aborted) {
        return false;
      }

      if (error instanceof Error && error.name === "TimeoutError") {
        lastError = error;
      } else {
        lastError = error instanceof Error ? error : new Error(String(error));
      }
    }

    if (attempt < MAX_ATTEMPTS - 1) {
      await new Promise((resolve) =>
        setTimeout(() => resolve(void 0), jitteredDelay(delay))
      );
      delay = Math.min(delay * 2, MAX_DELAY_MS);
    }
  }

  return false;
}