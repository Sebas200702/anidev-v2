/**
 * Unit tests for the lyrics response parser and the lyric preferences.
 *
 * @module domains/player/__tests__/services/lyrics-service
 */
import {
  createLyricsPrefsStore,
  fetchLyrics,
  mergeLyricsData,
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
    onDemand: [{ code: 'es', label: 'Spanish' }],
  }

  it('merges each translation into its line by index', () => {
    const data = parseLyricsResponse(body(lyrics))
    expect(data?.lines[0].tr).toEqual({ zh: '啊' })
    expect(data?.lines[1].tr).toBeUndefined()
    expect(data?.romajiStatus).toBe('partial')
    expect(data?.languages).toEqual([
      { code: 'zh', label: 'Chinese', source: 'netease', state: 'ready' },
      { code: 'es', label: 'Spanish', state: 'on-demand' },
    ])
    expect(data?.isAligned).toBe(false)
  })

  it('asks the API for a machine translation with ?lang=', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify(body(lyrics)), { status: 200 })
      )
    vi.stubGlobal('fetch', fetchMock)
    await fetchLyrics(5, 9, undefined, 'es')
    expect(fetchMock.mock.calls[0][0]).toBe(
      '/api/music/5/lyrics?cut=version:9&lang=es'
    )
    await fetchLyrics(5, undefined, undefined, 'es')
    expect(fetchMock.mock.calls[1][0]).toBe('/api/music/5/lyrics?lang=es')
    vi.unstubAllGlobals()
  })
})

describe('mergeLyricsData', () => {
  it('keeps translations fetched earlier when a new language arrives', () => {
    const mk = (code: string, text: string) =>
      parseLyricsResponse(
        body({
          synced: true,
          lines: [{ timeMs: 0, text: 'あ' }],
          translations: { [code]: { label: code, lines: [text] } },
          onDemand: [{ code: code === 'es' ? 'en' : 'es', label: 'x' }],
        })
      ) as NonNullable<ReturnType<typeof parseLyricsResponse>>
    const merged = mergeLyricsData(mk('es', 'hola'), mk('en', 'hi'))
    expect(merged.lines[0].tr).toEqual({ es: 'hola', en: 'hi' })
    expect(
      merged.languages.map((language) => [language.code, language.state])
    ).toEqual([
      ['es', 'ready'],
      ['en', 'ready'],
    ])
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
