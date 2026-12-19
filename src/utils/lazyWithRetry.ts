import React, { lazy, type ComponentType } from 'react';

const CHUNK_RELOAD_STORAGE_KEY = 'loftbar_chunk_reload_attempted_at';
const CHUNK_RELOAD_COOLDOWN_MS = 15_000;

export function isDynamicImportError(error: unknown): boolean {
  if (!error) return false;
  const message =
    error instanceof Error
      ? `${error.name}: ${error.message}`
      : typeof error === 'string'
        ? error
        : String(error);

  return (
    /Failed to fetch dynamically imported module/i.test(message) ||
    /Importing a module script failed/i.test(message) ||
    /error loading dynamically imported module/i.test(message) ||
    /Loading chunk [\w-]+ failed/i.test(message) ||
    /Unable to preload CSS/i.test(message)
  );
}

/**
 * Triggers a single safe page reload (with cooldown guard to prevent loops)
 * when a browser tab tries to load a stale Vite chunk hash after a new build.
 */
export function recoverFromStaleChunk(): boolean {
  if (typeof window === 'undefined') return false;

  try {
    const lastAttemptRaw = window.sessionStorage.getItem(CHUNK_RELOAD_STORAGE_KEY);
    const lastAttempt = lastAttemptRaw ? Number(lastAttemptRaw) : 0;
    const now = Date.now();

    if (Number.isFinite(lastAttempt) && now - lastAttempt < CHUNK_RELOAD_COOLDOWN_MS) {
      return false;
    }

    window.sessionStorage.setItem(CHUNK_RELOAD_STORAGE_KEY, String(now));
  } catch {
    // sessionStorage might be unavailable in strict private contexts; still reload once via URL param guard
    const url = new URL(window.location.href);
    if (url.searchParams.has('_r')) {
      return false;
    }
    url.searchParams.set('_r', String(Date.now()));
    window.location.replace(url.toString());
    return true;
  }

  window.location.reload();
  return true;
}

/**
 * Wrapper around React.lazy that automatically recovers from stale Vite chunk
 * errors caused by fresh builds while an older tab is still open.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>
): React.LazyExoticComponent<T> {
  return lazy(async () => {
    try {
      const mod = await importer();
      return mod;
    } catch (error) {
      if (isDynamicImportError(error)) {
        const reloading = recoverFromStaleChunk();
        if (reloading) {
          // Keep Suspense fallback visible until the browser finishes reloading.
          return new Promise<{ default: T }>(() => {});
        }
      }
      throw error;
    }
  });
}
