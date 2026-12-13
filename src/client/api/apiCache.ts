interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const SESSION_CACHE_PREFIX = 'stagepass_cache_v1:';

function readSessionEntry<T>(key: string): CacheEntry<T> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(`${SESSION_CACHE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEntry<T>;
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      typeof parsed.expiresAt !== 'number'
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeSessionEntry<T>(key: string, entry: CacheEntry<T>): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(`${SESSION_CACHE_PREFIX}${key}`, JSON.stringify(entry));
  } catch {
    // Ignore storage quota / private mode restrictions
  }
}

function removeSessionEntry(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(`${SESSION_CACHE_PREFIX}${key}`);
  } catch {
    // Ignore storage restrictions
  }
}

function clearSessionEntries(prefix?: string): void {
  if (typeof window === 'undefined') return;
  try {
    const keysToDelete: string[] = [];
    for (let i = 0; i < window.sessionStorage.length; i += 1) {
      const storageKey = window.sessionStorage.key(i);
      if (!storageKey || !storageKey.startsWith(SESSION_CACHE_PREFIX)) continue;
      const cacheKey = storageKey.slice(SESSION_CACHE_PREFIX.length);
      if (!prefix || cacheKey.startsWith(prefix)) {
        keysToDelete.push(storageKey);
      }
    }
    for (const k of keysToDelete) {
      window.sessionStorage.removeItem(k);
    }
  } catch {
    // Ignore storage restrictions
  }
}

/**
 * TTL-based client cache with in-flight request deduplication,
 * prefix invalidation, and optional sessionStorage warm backing.
 */
export class ApiCache {
  private readonly store = new Map<string, CacheEntry<unknown>>();
  private readonly inFlight = new Map<string, Promise<unknown>>();

  constructor(private readonly persistToSessionStorage = true) {}

  get<T>(key: string): T | undefined {
    const now = Date.now();
    const mem = this.store.get(key) as CacheEntry<T> | undefined;
    if (mem) {
      if (mem.expiresAt > now) {
        return mem.value;
      }
      this.store.delete(key);
      if (this.persistToSessionStorage) {
        removeSessionEntry(key);
      }
    }

    if (this.persistToSessionStorage) {
      const stored = readSessionEntry<T>(key);
      if (stored) {
        if (stored.expiresAt > now) {
          this.store.set(key, stored);
          return stored.value;
        }
        removeSessionEntry(key);
      }
    }

    return undefined;
  }

  set<T>(key: string, value: T, ttlMs: number): void {
    const entry: CacheEntry<T> = {
      value,
      expiresAt: Date.now() + Math.max(0, ttlMs),
    };
    this.store.set(key, entry);
    if (this.persistToSessionStorage) {
      writeSessionEntry(key, entry);
    }
  }

  async getOrFetch<T>(key: string, ttlMs: number, fetcher: () => Promise<T>): Promise<T> {
    const cached = this.get<T>(key);
    if (cached !== undefined) {
      return cached;
    }

    const existingPromise = this.inFlight.get(key) as Promise<T> | undefined;
    if (existingPromise) {
      return existingPromise;
    }

    const promise = fetcher()
      .then((result) => {
        this.set(key, result, ttlMs);
        this.inFlight.delete(key);
        return result;
      })
      .catch((err) => {
        this.inFlight.delete(key);
        throw err;
      });

    this.inFlight.set(key, promise);
    return promise;
  }

  invalidatePrefix(prefix: string): void {
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.store.delete(key);
      }
    }
    for (const key of this.inFlight.keys()) {
      if (key.startsWith(prefix)) {
        this.inFlight.delete(key);
      }
    }
    if (this.persistToSessionStorage) {
      clearSessionEntries(prefix);
    }
  }

  invalidatePrefixes(prefixes: string[]): void {
    for (const prefix of prefixes) {
      this.invalidatePrefix(prefix);
    }
  }

  clear(): void {
    this.store.clear();
    this.inFlight.clear();
    if (this.persistToSessionStorage) {
      clearSessionEntries();
    }
  }
}
