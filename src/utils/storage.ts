/**
 * Defensive localStorage helper with type safety and silent failure resilience.
 * Guards against JSON.parse crashes, QuotaExceededError, and corrupt local states.
 */

export function safeGetJSON<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined' || !window.localStorage) {
    return fallback;
  }

  try {
    const item = window.localStorage.getItem(key);
    if (item === null || item === undefined || item.trim() === '') {
      return fallback;
    }

    const parsed = JSON.parse(item);
    if (parsed === null || parsed === undefined) {
      return fallback;
    }

    return parsed as T;
  } catch (err) {
    console.warn(`[storage] Failed to parse key "${key}", using fallback:`, err);
    return fallback;
  }
}

export function safeSetJSON(key: string, value: unknown): boolean {
  if (typeof window === 'undefined' || !window.localStorage) {
    return false;
  }

  try {
    const serialized = JSON.stringify(value);
    window.localStorage.setItem(key, serialized);
    return true;
  } catch (err) {
    console.error(`[storage] Failed to save key "${key}":`, err);
    return false;
  }
}

export function safeRemove(key: string): boolean {
  if (typeof window === 'undefined' || !window.localStorage) {
    return false;
  }

  try {
    window.localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export function safeClearPrefix(prefix: string): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }

  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith(prefix)) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((k) => window.localStorage.removeItem(k));
  } catch (err) {
    console.warn(`[storage] Failed to clear keys with prefix "${prefix}":`, err);
  }
}
