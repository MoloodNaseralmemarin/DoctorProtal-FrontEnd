/**
 * Unit tests run in a Node environment without a DOM, so `localStorage` is
 * absent. AuthService intentionally guards every storage access, which makes
 * storage silently disabled under tests; provide a small in-memory Storage so
 * specs can verify token persistence the same way a browser would.
 */
if (typeof globalThis.localStorage === 'undefined') {
  const store = new Map<string, string>();

  const localStorageMock: Storage = {
    get length(): number {
      return store.size;
    },
    clear(): void {
      store.clear();
    },
    getItem(key: string): string | null {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number): string | null {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string): void {
      store.delete(key);
    },
    setItem(key: string, value: string): void {
      store.set(key, String(value));
    },
  };

  Object.defineProperty(globalThis, 'localStorage', {
    value: localStorageMock,
    configurable: true,
  });
}
