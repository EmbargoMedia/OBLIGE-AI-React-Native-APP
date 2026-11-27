// Pure in-memory account cache registry: no React or native storage dependencies.
const cacheClearers = new Set<() => void>();

/**
 * Registers an in-memory cache cleaner that runs synchronously on logout,
 * account switch, and withdrawal. Returns an unregister callback.
 */
export function registerInMemoryCacheClearer(clearer: () => void): () => void {
  cacheClearers.add(clearer);
  return () => {
    cacheClearers.delete(clearer);
  };
}

/**
 * Immediately clears all registered module-level in-memory caches so account A's
 * state cannot leak into guest mode or account B.
 */
export function purgeAllInMemoryAccountCaches(): void {
  for (const clearer of cacheClearers) {
    try {
      clearer();
    } catch {
      // Never allow one cache clearer failure to block purging remaining caches.
    }
  }
}
