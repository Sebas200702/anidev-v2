/**
 * Unit tests for the lyric word-sync preference.
 *
 * @module domains/player/__tests__/services/lyrics-sync-pref
 */
import { createLyricsPrefsStore } from '@player/services/lyrics'
import { describe, expect, it } from 'vitest'

const createStorage = () => {
  const data = new Map<string, string>()
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  }
}

describe('lyrics sync preference', () => {
  it('defaults to line and remembers the word-sync opt-in', () => {
    const storage = createStorage()
    const store = createLyricsPrefsStore(storage)
    expect(store.getState().sync).toBe('line')
    store.getState().setSync('auto')
    expect(createLyricsPrefsStore(storage).getState().sync).toBe('auto')
    store.getState().setSync('line')
    expect(createLyricsPrefsStore(storage).getState().sync).toBe('line')
  })

  it('resets prefs stored before the versioned shape to line', () => {
    const storage = createStorage()
    storage.setItem(
      'anidev:player:lyrics-prefs',
      '{"layers":["original"],"isVisible":true,"sync":"auto"}'
    )
    const state = createLyricsPrefsStore(storage).getState()
    expect(state.sync).toBe('line')
    expect(state.layers).toEqual(['original'])
  })

  it('ignores an unknown stored value', () => {
    const storage = createStorage()
    storage.setItem('anidev:player:lyrics-prefs', '{"sync":"word","version":2}')
    expect(createLyricsPrefsStore(storage).getState().sync).toBe('line')
  })
})
