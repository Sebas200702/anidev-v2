/**
 * Unit tests for the lyrics response parser and the lyric preferences.
 *
 * @module domains/player/__tests__/services/lyrics-service
 */
import {
  createLyricsPrefsStore,
  parseLyricsResponse,
} from '@player/services/lyrics'
import { describe, expect, it } from 'vitest'

const createStorage = () => {
  const map = new Map<string, string>()
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
  }
}

const body = (lyrics: unknown, cutStatus?: string) => ({
  data: { lyrics, cutStatus },
})

describe('parseLyricsResponse', () => {
  it('is empty when the track has no lyrics', () => {
    expect(parseLyricsResponse(body(null))).toBeUndefined()
    expect(
      parseLyricsResponse(body({ lines: [], synced: true }))
    ).toBeUndefined()
    expect(parseLyricsResponse({})).toBeUndefined()
  })

  it('reads synced lines', () => {
    const data = parseLyricsResponse(
      body(
        { synced: true, aligned: true, lines: [{ timeMs: 0, text: 'a' }] },
        'aligned'
      )
    )
    expect(data).toMatchObject({ isSynced: true, isPending: false })
    expect(data?.lines).toHaveLength(1)
  })

  it('treats lines without time as unsynced even when flagged synced', () => {
    const data = parseLyricsResponse(
      body({ synced: true, aligned: false, lines: [{ text: 'a' }] })
    )
    expect(data?.isSynced).toBe(false)
  })

  it('marks a cut still being aligned as pending', () => {
    const data = parseLyricsResponse(
      body(
        { synced: true, aligned: false, lines: [{ timeMs: 0, text: 'a' }] },
        'pending'
      )
    )
    expect(data).toMatchObject({ isSynced: true, isPending: true })
  })
})

describe('lyric preferences', () => {
  it('toggles layers and remembers them', () => {
    const storage = createStorage()
    const store = createLyricsPrefsStore(storage)
    expect(store.getState().layers).toEqual(['original', 'es'])
    store.getState().toggleLayer('romaji')
    store.getState().toggleLayer('es')
    expect(store.getState().layers).toEqual(['original', 'romaji'])
    expect(createLyricsPrefsStore(storage).getState().layers).toEqual([
      'original',
      'romaji',
    ])
  })

  it('nudges the offset by steps inside a limit and resets it', () => {
    const store = createLyricsPrefsStore(createStorage())
    store.getState().nudgeOffset(100)
    store.getState().nudgeOffset(100)
    expect(store.getState().offsetMs).toBe(200)
    store.getState().nudgeOffset(-99_000)
    expect(store.getState().offsetMs).toBe(-10_000)
    store.getState().resetOffset()
    expect(store.getState().offsetMs).toBe(0)
  })
})
