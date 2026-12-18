/**
 * A `localStorage` that works under any Node version.
 *
 * @module domains/settings/__tests__/support/memory-storage
 * @remarks
 * Node 25+ puts its own `localStorage` on `globalThis`, which throws or is
 * `undefined` without `--localstorage-file`, and it hides the one of the
 * test DOM. Tests that need storage install this one instead.
 */
import { vi } from 'vitest'

const createStorage = (): Storage => {
  let items = new Map<string, string>()
  return {
    get length() {
      return items.size
    },
    clear: () => {
      items = new Map()
    },
    getItem: (key) => items.get(key) ?? null,
    key: (index) => [...items.keys()][index] ?? null,
    removeItem: (key) => {
      items.delete(key)
    },
    setItem: (key, value) => {
      items.set(key, String(value))
    },
  }
}

/** Replaces `localStorage` with an empty in-memory one. */
export const installMemoryStorage = (): Storage => {
  const storage = createStorage()
  vi.stubGlobal('localStorage', storage)
  return storage
}
