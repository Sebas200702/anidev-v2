/**
 * Unit tests for the cache-backed source lookup repository.
 *
 * @module domains/streaming/__tests__/repositories/episode-source
 * @remarks
 * Sources live in the playback cache, addressed by their ref. Covers the
 * narrow projection (ref/src/headers/coordinates only — never the resolved
 * upstream URL), the undefined-on-miss contract and the header normalization.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { getCachedEpisodePlayback } = vi.hoisted(() => ({
  getCachedEpisodePlayback: vi.fn(),
}))
vi.mock('@streaming/cache/episode-playback', () => ({
  getCachedEpisodePlayback,
}))

const { episodeSourceRepository } = await import(
  '@streaming/repositories/episode-source'
)

const source = (provider: string, audio: string, priority: number) => ({
  ref: `9.${provider}.${audio}`,
  provider,
  serverName: 'S',
  format: 'hls',
  quality: '1080p',
  audio,
  priority,
  src: `sealed-${provider}-${audio}`,
  headers: null as Record<string, unknown> | null,
  audioLanguage: 'ja',
  hardsubLanguage: null,
})

const playback = (sources: ReturnType<typeof source>[]) => ({
  episodeId: 9,
  malId: 5114,
  episodeNumber: 7,
  complete: true,
  storedAt: 1,
  sources,
  subtitles: [
    { language: 'English', src: 'https://s.example.com/en.vtt' },
    { language: 'Spanish', src: 'https://s.example.com/es.vtt' },
  ],
})

beforeEach(() => {
  vi.clearAllMocks()
  getCachedEpisodePlayback.mockResolvedValue(undefined)
})

describe('episodeSourceRepository.getEpisodeSourceById', () => {
  it('returns undefined for a malformed ref without touching the cache', async () => {
    expect(
      await episodeSourceRepository.getEpisodeSourceById('999')
    ).toBeUndefined()
    expect(getCachedEpisodePlayback).not.toHaveBeenCalled()
  })

  it('returns undefined when the episode is not cached', async () => {
    expect(
      await episodeSourceRepository.getEpisodeSourceById('9.sun.sub')
    ).toBeUndefined()
    expect(getCachedEpisodePlayback).toHaveBeenCalledWith(9)
  })

  it('returns undefined when the episode is cached without that source', async () => {
    getCachedEpisodePlayback.mockResolvedValue(
      playback([source('bee', 'sub', 1)])
    )
    expect(
      await episodeSourceRepository.getEpisodeSourceById('9.sun.sub')
    ).toBeUndefined()
  })

  it('maps the source to the narrow shape and normalizes the headers', async () => {
    const withHeaders = {
      ...source('sun', 'sub', 1),
      headers: { Referer: 'https://ultracloud.cc/', junk: 42 },
    }
    getCachedEpisodePlayback.mockResolvedValue(playback([withHeaders]))
    expect(
      await episodeSourceRepository.getEpisodeSourceById('9.sun.sub')
    ).toEqual({
      id: '9.sun.sub',
      src: 'sealed-sun-sub',
      provider: 'sun',
      headers: { Referer: 'https://ultracloud.cc/' },
      episodeId: 9,
      malId: 5114,
      episodeNumber: 7,
    })
  })

  it('keeps headers null when the source has none', async () => {
    getCachedEpisodePlayback.mockResolvedValue(
      playback([source('sun', 'dub', 1)])
    )
    const row = await episodeSourceRepository.getEpisodeSourceById('9.sun.dub')
    expect(row?.headers).toBeNull()
  })
})

describe('episodeSourceRepository.getEpisodeSourcesByEpisodeId', () => {
  it('returns the cached playback metadata keeping the cache order', async () => {
    getCachedEpisodePlayback.mockResolvedValue(
      playback([source('sun', 'sub', 1), source('bee', 'dub', 2)])
    )
    const rows = await episodeSourceRepository.getEpisodeSourcesByEpisodeId(9)
    expect(rows.map((row) => row.id)).toEqual(['9.sun.sub', '9.bee.dub'])
    expect(rows[0]).toEqual({
      id: '9.sun.sub',
      provider: 'sun',
      serverName: 'S',
      format: 'hls',
      quality: '1080p',
      audio: 'sub',
      priority: 1,
      src: 'sealed-sun-sub',
      audioLanguage: 'ja',
      hardsubLanguage: null,
    })
  })

  it('never exposes headers in the playback metadata', async () => {
    getCachedEpisodePlayback.mockResolvedValue(
      playback([{ ...source('sun', 'sub', 1), headers: { X: 'y' } }])
    )
    const [row] = await episodeSourceRepository.getEpisodeSourcesByEpisodeId(9)
    expect(row).not.toHaveProperty('headers')
  })

  it('returns an empty list on a cache miss', async () => {
    expect(
      await episodeSourceRepository.getEpisodeSourcesByEpisodeId(9)
    ).toEqual([])
  })
})

describe('episodeSourceRepository.getEpisodeSubtitlesByEpisodeId', () => {
  it('numbers the cached tracks in resolve order', async () => {
    getCachedEpisodePlayback.mockResolvedValue(
      playback([source('sun', 'sub', 1)])
    )
    expect(
      await episodeSourceRepository.getEpisodeSubtitlesByEpisodeId(9)
    ).toEqual([
      { id: 1, language: 'English', src: 'https://s.example.com/en.vtt' },
      { id: 2, language: 'Spanish', src: 'https://s.example.com/es.vtt' },
    ])
  })

  it('returns an empty list on a cache miss', async () => {
    expect(
      await episodeSourceRepository.getEpisodeSubtitlesByEpisodeId(9)
    ).toEqual([])
  })
})

describe('episodeSourceRepository skip times', () => {
  it('lists the segments with the source that carries them', async () => {
    const skipTimes = [{ kind: 'Opening', startSeconds: 100, endSeconds: 190 }]
    getCachedEpisodePlayback.mockResolvedValue(
      playback([
        { ...source('sun', 'sub', 1), skipTimes } as never,
        source('bee', 'sub', 2),
      ])
    )
    const rows = await episodeSourceRepository.getEpisodeSourcesByEpisodeId(9)
    expect(rows[0]?.skipTimes).toEqual(skipTimes)
    expect(rows[1] && 'skipTimes' in rows[1]).toBe(false)
  })
})
