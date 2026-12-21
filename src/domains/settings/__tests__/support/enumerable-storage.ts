/**
 * A `localStorage` whose keys show in `Object.keys`, like the browser's.
 *
 * @module domains/settings/__tests__/support/enumerable-storage
 */
import { vi } from 'vitest'

/** Replaces `localStorage` with an empty one that lists its own keys. */
export const installEnumerableStorage = (): Storage => {
  const storage: Record<string, unknown> = {}
  const method = (name: string, fn: unknown) =>
    Object.defineProperty(storage, name, { value: fn, enumerable: false })
  method('getItem', (key: string) =>
    Object.hasOwn(storage, key) ? String(storage[key]) : null
  )
  method('setItem', (key: string, value: string) => {
    storage[key] = String(value)
  })
  method('removeItem', (key: string) => {
    delete storage[key]
  })
  method('clear', () => {
    for (const key of Object.keys(storage)) delete storage[key]
  })
  vi.stubGlobal('localStorage', storage)
  return storage as unknown as Storage
}
