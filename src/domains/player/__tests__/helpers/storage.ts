import { afterEach, beforeEach, vi } from 'vitest'

/** In-memory `Storage` stand-in with the read, write and remove calls. */
export const createStorage = () => {
  const data = new Map<string, string>()
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  }
}

/** Gives each test fresh in-memory `localStorage` and `sessionStorage`. */
export const stubWebStorageEachTest = () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createStorage())
    vi.stubGlobal('sessionStorage', createStorage())
  })
  afterEach(() => vi.unstubAllGlobals())
}
