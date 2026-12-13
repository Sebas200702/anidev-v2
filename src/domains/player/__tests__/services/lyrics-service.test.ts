/**
 * Unit tests for the lyrics response parser and the lyric preferences.
 *
 * @module domains/player/__tests__/services/lyrics-service
 */
import {
  createLyricsPrefsStore,
  fetchLyrics,
  parseLyricsResponse,
} from '@player/services/lyrics'
import { describe, expect, it, vi } from 'vitest'

const createStorage = () => {
  const map = new Map<string, string>()
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
    removeItem: (key: string) => void map.delete(key),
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

describe('parseLyricsResponse languages', () => {
  const lyrics = {
    synced: true,
    aligned: false,
    romajiStatus: 'partial',
    lines: [
      { timeMs: 0, text: 'あ', romaji: 'a' },
      { timeMs: 1000, text: 'い' },
    ],
    translations: {
      zh: { source: 'netease', label: 'Chinese', lines: ['啊', null] },
    },
  }

  it('merges each translation into its line by index', () => {
    const data = parseLyricsResponse(body(lyrics))
    expect(data?.lines[0].tr).toEqual({ zh: '啊' })
    expect(data?.lines[1].tr).toBeUndefined()
    expect(data?.romajiStatus).toBe('partial')
    expect(data?.languages).toEqual([
      { code: 'zh', label: 'Chinese', source: 'netease' },
    ])
    expect(data?.isAligned).toBe(false)
  })
})

describe('fetchLyrics', () => {
  it('asks only for the cut, never for a language', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({}), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    await fetchLyrics(5, 9)
    await fetchLyrics(5, undefined)
    expect(fetchMock.mock.calls[0][0]).toBe('/api/music/5/lyrics?cut=version:9')
    expect(fetchMock.mock.calls[1][0]).toBe('/api/music/5/lyrics')
    vi.unstubAllGlobals()
  })
})

describe('lyric preferences per song', () => {
  it('remembers the offset and the fit choice per song', () => {
    const storage = createStorage()
    const store = createLyricsPrefsStore(storage)
    store.getState().setSong(7)
    store.getState().nudgeOffset(300)
    store.getState().toggleFit()
    expect(storage.getItem('anidev:lyrics:offset:7')).toBe('300')
    const again = createLyricsPrefsStore(storage)
    again.getState().setSong(7)
    expect(again.getState()).toMatchObject({ offsetMs: 300, isFitted: true })
    again.getState().setSong(8)
    expect(again.getState()).toMatchObject({ offsetMs: 0, isFitted: false })
  })

  it('clears the stored offset on reset', () => {
    const storage = createStorage()
    const store = createLyricsPrefsStore(storage)
    store.getState().setSong(7)
    store.getState().nudgeOffset(300)
    store.getState().resetOffset()
    expect(store.getState().offsetMs).toBe(0)
    expect(storage.getItem('anidev:lyrics:offset:7')).toBeNull()
  })

  it('toggles language codes and keeps the fixed order', () => {
    const store = createLyricsPrefsStore(createStorage())
    store.getState().toggleLayer('zh')
    store.getState().toggleLayer('romaji')
    expect(store.getState().layers).toEqual(['original', 'romaji', 'es', 'zh'])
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
