import { vi } from 'vitest'

/**
 * In-memory `Storage` whose keys are enumerable (`Object.keys(storage)`), the
 * way real `localStorage` is, installed as `localStorage` for one test.
 */
export const installMemoryStorage = (): Storage => {
  const store = new Map<string, string>()
  const methods = {
    get length() {
      return store.size
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => [...store.keys()][index] ?? null,
    removeItem: (key: string) => void store.delete(key),
    setItem: (key: string, value: string) => void store.set(key, String(value)),
  }
  const storage = new Proxy(methods, {
    ownKeys: () => [...store.keys()],
    has: (_t, key) => typeof key === 'string' && store.has(key),
    getOwnPropertyDescriptor: (_t, key) =>
      typeof key === 'string' && store.has(key)
        ? { enumerable: true, configurable: true, value: store.get(key) }
        : undefined,
  }) as unknown as Storage
  vi.stubGlobal('localStorage', storage)
  Object.defineProperty(window, 'localStorage', {
    value: storage,
    configurable: true,
  })
  return storage
}
