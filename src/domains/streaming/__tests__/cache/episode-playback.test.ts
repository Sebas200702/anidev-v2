/**
 * Unit tests for the 24h episode playback cache.
 *
 * @module domains/streaming/__tests__/cache/episode-playback
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { set, get, del } = vi.hoisted(() => ({
  set: vi.fn(),
  get: vi.fn(),
  del: vi.fn(),
}))
vi.mock('@lib/cache/client', () => ({ redis: { set, get, del } }))

const store = await import('../../cache/episode-playback')

const playback = (complete: boolean) => ({
  episodeId: 9,
  malId: 100,
  episodeNumber: 3,
  complete,
  storedAt: 1_000,
  sources: [
    {
      ref: '9.sun.sub',
      provider: 'sun',
      serverName: 'S',
      format: 'hls',
      quality: null,
      audio: 'sub',
      priority: 10,
      src: 'sealed',
      headers: null,
      audioLanguage: 'ja',
      hardsubLanguage: null,
    },
  ],
  subtitles: [{ language: 'es', src: 'https://s.example.com/a.vtt' }],
})

beforeEach(() => {
  vi.clearAllMocks()
  store.resetEpisodePlaybackMemory()
})

describe('keys', () => {
  it('keys the entry by episode id', () => {
    expect(store.buildEpisodePlaybackKey(9)).toBe('episode-playback:9')
  })
})

describe('setEpisodePlayback', () => {
  it('stores a complete entry for 24h', async () => {
    set.mockResolvedValue('OK')
    await store.setEpisodePlayback(playback(true))
    expect(set).toHaveBeenCalledWith(
      'episode-playback:9',
      JSON.stringify(playback(true)),
      'EX',
      86_400
    )
  })

  it('stores a partial entry only briefly', async () => {
    set.mockResolvedValue('OK')
    await store.setEpisodePlayback(playback(false))
    expect(set.mock.calls[0]?.[3]).toBe(60)
  })

  it('does not store an entry without sources', async () => {
    await store.setEpisodePlayback({ ...playback(true), sources: [] })
    expect(set).not.toHaveBeenCalled()
  })

  it('never throws when Dragonfly fails', async () => {
    set.mockRejectedValue(new Error('down'))
    await expect(
      store.setEpisodePlayback(playback(true))
    ).resolves.toBeUndefined()
  })
})

describe('getEpisodePlayback', () => {
  it('returns the parsed entry', async () => {
    get.mockResolvedValue(JSON.stringify(playback(true)))
    expect(await store.getCachedEpisodePlayback(9)).toEqual(playback(true))
    expect(get).toHaveBeenCalledWith('episode-playback:9')
  })

  it('returns undefined on a miss', async () => {
    get.mockResolvedValue(null)
    expect(await store.getCachedEpisodePlayback(9)).toBeUndefined()
  })

  it('returns undefined on corrupt JSON and on Dragonfly errors', async () => {
    get.mockResolvedValueOnce('{not json')
    expect(await store.getCachedEpisodePlayback(9)).toBeUndefined()
    get.mockRejectedValueOnce(new Error('down'))
    expect(await store.getCachedEpisodePlayback(9)).toBeUndefined()
  })
})

describe('deleteEpisodePlayback', () => {
  it('DELs the entry and never throws', async () => {
    del.mockRejectedValue(new Error('down'))
    await expect(store.deleteEpisodePlayback(9)).resolves.toBeUndefined()
    expect(del).toHaveBeenCalledWith('episode-playback:9')
  })
})

describe('in-process fallback when Dragonfly is down', () => {
  it('serves a just-written entry from memory when Redis fails both ways', async () => {
    set.mockRejectedValue(new Error('down'))
    get.mockRejectedValue(new Error('down'))
    await store.setEpisodePlayback(playback(true))
    expect(await store.getCachedEpisodePlayback(9)).toEqual(playback(true))
  })

  it('prefers Redis when it has the entry', async () => {
    set.mockResolvedValue('OK')
    await store.setEpisodePlayback(playback(false))
    get.mockResolvedValue(JSON.stringify(playback(true)))
    expect((await store.getCachedEpisodePlayback(9))?.complete).toBe(true)
  })

  it('forgets the memory copy after its short lifetime', async () => {
    vi.useFakeTimers()
    try {
      set.mockRejectedValue(new Error('down'))
      get.mockRejectedValue(new Error('down'))
      await store.setEpisodePlayback(playback(true))
      vi.advanceTimersByTime(121_000)
      expect(await store.getCachedEpisodePlayback(9)).toBeUndefined()
    } finally {
      vi.useRealTimers()
    }
  })

  it('drops the memory copy on delete', async () => {
    set.mockRejectedValue(new Error('down'))
    get.mockRejectedValue(new Error('down'))
    await store.setEpisodePlayback(playback(true))
    await store.deleteEpisodePlayback(9)
    expect(await store.getCachedEpisodePlayback(9)).toBeUndefined()
  })
})
