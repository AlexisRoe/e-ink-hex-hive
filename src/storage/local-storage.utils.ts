/**
 * Reads JSON from localStorage. Returns `fallback` when the key is missing,
 * unreadable or fails `isValid`; stored data is treated as untrusted.
 */
export function readJson<T>(key: string, isValid: (value: unknown) => value is T, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);

    if (!raw) return fallback;

    const value: unknown = JSON.parse(raw);

    return isValid(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Writes JSON to localStorage. Returns false when the storage is full or unavailable:
 * the old value stays and the app keeps working for this session.
 */
export function writeJson(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));

    return true;
  } catch {
    return false;
  }
}
