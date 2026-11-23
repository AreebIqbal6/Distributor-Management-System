import { get, set, del } from 'idb-keyval';
import { safeGetJSON } from './storage';

/**
 * Enterprise IndexedDB Storage Adapter
 * Designed for 100,000+ records (100MB+ storage capacity) with zero 5MB QuotaExceededError risks.
 * Gracefully degrades to localStorage in environments without IndexedDB.
 */

const isIndexedDBAvailable = (): boolean => {
  try {
    return (
      typeof window !== 'undefined' &&
      typeof indexedDB !== 'undefined' &&
      window.indexedDB !== null &&
      window.indexedDB !== undefined
    );
  } catch {
    return false;
  }
};

/**
 * Asynchronously retrieve an item from IndexedDB, with transparent fallback to localStorage.
 */
export async function idbGet<T>(key: string, fallback: T): Promise<T> {
  if (!isIndexedDBAvailable()) {
    return safeGetJSON<T>(key, fallback);
  }

  try {
    const val = await get<T>(key);
    if (val !== undefined && val !== null) {
      return val;
    }

    // Transparent migration check: if key is in localStorage, migrate it to IndexedDB
    const localVal = safeGetJSON<T | null>(key, null);
    if (localVal !== null && localVal !== undefined) {
      // Async write to IndexedDB in background
      set(key, localVal).catch((err) => console.warn('[idbStorage] Background migration failed for:', key, err));
      return localVal;
    }

    return fallback;
  } catch (err) {
    console.warn(`[idbStorage] Failed to read key "${key}" from IndexedDB, falling back to localStorage:`, err);
    return safeGetJSON<T>(key, fallback);
  }
}

/**
 * Asynchronously save an item into IndexedDB.
 */
export async function idbSet<T>(key: string, value: T): Promise<boolean> {
  if (!isIndexedDBAvailable()) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  try {
    await set(key, value);
    return true;
  } catch (err) {
    console.warn(`[idbStorage] Failed to save key "${key}" to IndexedDB:`, err);
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }
}

/**
 * Delete an item from IndexedDB and localStorage.
 */
export async function idbDel(key: string): Promise<boolean> {
  let success = true;
  if (isIndexedDBAvailable()) {
    try {
      await del(key);
    } catch (err) {
      console.warn(`[idbStorage] Failed to delete key "${key}" from IndexedDB:`, err);
      success = false;
    }
  }

  try {
    localStorage.removeItem(key);
  } catch {}

  return success;
}

/**
 * Cleanly migrates large keys from localStorage into IndexedDB to prevent QuotaExceededError.
 */
export async function migrateLargeKeysToIndexedDB(keys: string[]): Promise<void> {
  if (!isIndexedDBAvailable()) return;

  for (const k of keys) {
    try {
      const item = localStorage.getItem(k);
      if (item && item.length > 50000) {
        // Blob is larger than 50KB: migrate to IndexedDB and prune from localStorage
        const parsed = JSON.parse(item);
        await set(k, parsed);
        localStorage.removeItem(k);
      }
    } catch (err) {
      console.warn(`[idbStorage] Pruning migration skipped for "${k}":`, err);
    }
  }
}
