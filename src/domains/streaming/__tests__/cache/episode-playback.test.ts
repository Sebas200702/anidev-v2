/**
 * Unit tests for the 24h episode playback cache.
 *
 * @module domains/streaming/__tests__/cache/episode-playback
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { set, get, del, pttl } = vi.hoisted(() => ({
  set: vi.fn(),
  get: vi.fn(),
  del: vi.fn(),
  pttl: vi.fn(),
}))
vi.mock('@lib/cache/client', () => ({ redis: { set, get, del, pttl } }))

const store = await import('@streaming/cache/episode-playback')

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
    expect(store.buildEpisodePlaybackKey(9)).toBe('episode-playback:v3:9')
  })
})

describe('setEpisodePlayback', () => {
  it('stores a complete entry for 24h', async () => {
    set.mockResolvedValue('OK')
    await store.setEpisodePlayback(playback(true))
    expect(set).toHaveBeenCalledWith(
      'episode-playback:v3:9',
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
    expect(get).toHaveBeenCalledWith('episode-playback:v3:9')
  })

  it('keeps the storyboard of a source when reading it back', async () => {
    const entry = playback(true)
    const thumbnails = {
      url: 'https://cdn.example.com/board.vtt',
      headers: { Referer: 'https://cdn.example.com/' },
    }
    entry.sources[0] = { ...entry.sources[0], thumbnails } as never
    get.mockResolvedValue(JSON.stringify(entry))
    const read = await store.getCachedEpisodePlayback(9)
    expect(read?.sources[0].thumbnails).toEqual(thumbnails)
  })

  it('keeps the skip times of a source when reading it back', async () => {
    const entry = playback(true)
    const skipTimes = [{ kind: 'Opening', startSeconds: 100, endSeconds: 190 }]
    entry.sources[0] = { ...entry.sources[0], skipTimes } as never
    get.mockResolvedValue(JSON.stringify(entry))
    const read = await store.getCachedEpisodePlayback(9)
    expect(read?.sources[0].skipTimes).toEqual(skipTimes)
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
})

describe('a partial write never shrinks a complete entry', () => {
  const sourceOf = (provider: string, src: string) => ({
    ...playback(true).sources[0],
    ref: `9.${provider}.sub`,
    provider,
    src,
  })

  it('unions by ref, lets the new link win and stays complete', async () => {
    const existing = {
      ...playback(true),
      sources: [sourceOf('sun', 'old-sun'), sourceOf('bee', 'old-bee')],
    }
    get.mockResolvedValue(JSON.stringify(existing))
    pttl.mockResolvedValue(40_000)
    set.mockResolvedValue('OK')

    await store.setEpisodePlayback({
      ...playback(false),
      sources: [sourceOf('sun', 'new-sun')],
    })

    const [key, payload, mode, ttl] = set.mock.calls[0] ?? []
    expect(key).toBe('episode-playback:v3:9')
    expect(mode).toBe('PX')
    expect(ttl).toBe(40_000)
    const stored = JSON.parse(payload as string)
    expect(stored.complete).toBe(true)
    expect(stored.storedAt).toBe(existing.storedAt)
    expect(
      stored.sources.map((s: { ref: string; src: string }) => [s.ref, s.src])
    ).toEqual([
      ['9.bee.sub', 'old-bee'],
      ['9.sun.sub', 'new-sun'],
    ])
  })

  it('keeps skip times with their own source across a refresh', async () => {
    const times = (startSeconds: number) => [
      { kind: 'Opening', startSeconds, endSeconds: startSeconds + 90 },
    ]
    get.mockResolvedValue(
      JSON.stringify({
        ...playback(true),
        sources: [
          { ...sourceOf('sun', 'old-sun'), skipTimes: times(10) },
          { ...sourceOf('bee', 'old-bee'), skipTimes: times(20) },
        ],
      })
    )
    pttl.mockResolvedValue(40_000)
    set.mockResolvedValue('OK')

    await store.setEpisodePlayback({
      ...playback(false),
      sources: [
        sourceOf('sun', 'new-sun'),
        { ...sourceOf('hop', 'new-hop'), ref: '9.hop.dub', audio: 'dub' },
      ],
    })

    const stored = JSON.parse(set.mock.calls[0]?.[1] as string)
    expect(
      stored.sources.map((s: { ref: string; skipTimes?: unknown }) => [
        s.ref,
        s.skipTimes,
      ])
    ).toEqual([
      ['9.bee.sub', times(20)],
      ['9.hop.dub', undefined],
      // A new link may be another cut: the old segments do not follow it.
      ['9.sun.sub', undefined],
    ])
  })

  it('falls back to a short life when the remaining TTL is unknown', async () => {
    get.mockResolvedValue(JSON.stringify(playback(true)))
    pttl.mockResolvedValue(-2)
    set.mockResolvedValue('OK')
    await store.setEpisodePlayback(playback(false))
    expect(set.mock.calls[0]?.[2]).toBe('EX')
    expect(set.mock.calls[0]?.[3]).toBe(60)
  })

  it('a complete write replaces whatever was there', async () => {
    get.mockResolvedValue(JSON.stringify(playback(false)))
    set.mockResolvedValue('OK')
    await store.setEpisodePlayback(playback(true))
    expect(get).not.toHaveBeenCalled()
    expect(set.mock.calls[0]?.[3]).toBe(86_400)
  })

  it('a partial write over a partial entry just replaces it', async () => {
    get.mockResolvedValue(JSON.stringify(playback(false)))
    set.mockResolvedValue('OK')
    await store.setEpisodePlayback(playback(false))
    expect(set.mock.calls[0]?.[3]).toBe(60)
  })
})

describe('reading a value of the wrong shape', () => {
  it.each([
    '{"foo":1}',
    '[]',
    '"text"',
    '{"episodeId":9,"sources":"x","subtitles":[]}',
  ])('treats %s as a miss', async (raw) => {
    get.mockResolvedValue(raw)
    expect(await store.getCachedEpisodePlayback(9)).toBeUndefined()
  })
})
