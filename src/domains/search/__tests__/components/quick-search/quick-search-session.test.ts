/**
 * Unit tests for the quick-search query kept across page navigations.
 *
 * @module domains/search/__tests__/components/quick-search/quick-search-session
 */
import { describe, expect, it } from 'vitest'
import {
  readSearchSession,
  saveSearchSession,
} from '@search/components/quick-search/session/storage'

const memoryStorage = () => {
  const values = new Map<string, string>()
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    removeItem: (key: string) => void values.delete(key),
  }
}

describe('quick-search session', () => {
  it('round-trips the query and the tab', () => {
    const storage = memoryStorage()
    saveSearchSession(storage, { q: 'frieren', scope: 'manga' })
    expect(readSearchSession(storage)).toEqual({ q: 'frieren', scope: 'manga' })
  })

  it('starts empty on the All tab when nothing was saved', () => {
    expect(readSearchSession(memoryStorage())).toEqual({ q: '', scope: 'all' })
  })

  it('ignores a corrupted or unknown entry', () => {
    const storage = memoryStorage()
    storage.setItem('anidev:quick-search', '{not json')
    expect(readSearchSession(storage)).toEqual({ q: '', scope: 'all' })
    storage.setItem(
      'anidev:quick-search',
      JSON.stringify({ q: 42, scope: 'planets' })
    )
    expect(readSearchSession(storage)).toEqual({ q: '', scope: 'all' })
  })

  it('never throws when storage is unavailable', () => {
    const broken = {
      getItem: () => {
        throw new Error('denied')
      },
      setItem: () => {
        throw new Error('denied')
      },
      removeItem: () => {},
    }
    expect(() =>
      saveSearchSession(broken, { q: 'x', scope: 'all' })
    ).not.toThrow()
    expect(readSearchSession(broken)).toEqual({ q: '', scope: 'all' })
  })
})
