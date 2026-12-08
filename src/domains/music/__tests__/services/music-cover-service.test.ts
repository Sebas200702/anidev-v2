/**
 * Tests for {@link musicCoverService.resolveCoverUrl}.
 *
 * @module domains/music/__tests__/services/music-cover-service
 * @remarks Repositories, the cache and the JSON fetcher are mocked: the test
 * pins the lookup order (Apple id → Spotify oEmbed → iTunes search) and the
 * cache contract (hits skip lookups, misses are remembered too).
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const mocks = vi.hoisted(() => ({
  getMusicById: vi.fn(),
  findStreamsByMusicId: vi.fn(),
  findArtistsByMusicId: vi.fn(),
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
  fetchJson: vi.fn(),
}))

vi.mock('@music/repositories/music', () => ({
  musicRepository: { getMusicById: mocks.getMusicById },
}))
vi.mock('@music/repositories/music-stream', () => ({
  musicStreamRepository: { findStreamsByMusicId: mocks.findStreamsByMusicId },
}))
vi.mock('@music/repositories/music-relation', () => ({
  musicRelationRepository: { findArtistsByMusicId: mocks.findArtistsByMusicId },
}))
vi.mock('@lib/cache', () => ({
  cacheGet: mocks.cacheGet,
  cacheSet: mocks.cacheSet,
}))
vi.mock('@music/services/music-cover/fetch-json', () => ({
  fetchJson: mocks.fetchJson,
}))

import { CacheTtl } from '@lib/cache/config'
import { musicCoverService } from '@music/services/music-cover'

const ARTWORK = 'https://is1-ssl.mzstatic.com/a.jpg/100x100bb.jpg'
const apple = {
  provider: 'apple',
  url: 'https://music.apple.com/jp/album/x',
  externalId: '1537418083',
  country: 'jp',
}
const spotify = {
  provider: 'spotify',
  url: 'https://open.spotify.com/track/abc',
  externalId: 'abc',
  country: null,
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.cacheGet.mockResolvedValue(null)
  mocks.getMusicById.mockResolvedValue({ id: 7, title: 'Uso' })
  mocks.findArtistsByMusicId.mockResolvedValue([{ name: 'SID' }])
  mocks.findStreamsByMusicId.mockResolvedValue([])
  mocks.fetchJson.mockResolvedValue(undefined)
})

describe('musicCoverService.resolveCoverUrl', () => {
  it('serves a cached cover without any lookup', async () => {
    mocks.cacheGet.mockResolvedValue({ url: 'https://cached/c.jpg' })

    expect(await musicCoverService.resolveCoverUrl(7)).toBe(
      'https://cached/c.jpg'
    )
    expect(mocks.getMusicById).not.toHaveBeenCalled()
    expect(mocks.fetchJson).not.toHaveBeenCalled()
  })

  it('serves a cached miss as undefined without any lookup', async () => {
    mocks.cacheGet.mockResolvedValue({ url: null })

    expect(await musicCoverService.resolveCoverUrl(7)).toBeUndefined()
    expect(mocks.fetchJson).not.toHaveBeenCalled()
  })

  it('looks the Apple track up first and caches the cover', async () => {
    mocks.findStreamsByMusicId.mockResolvedValue([spotify, apple])
    mocks.fetchJson.mockResolvedValueOnce({
      results: [{ artworkUrl100: ARTWORK }],
    })

    const url = await musicCoverService.resolveCoverUrl(7)

    expect(url).toBe('https://is1-ssl.mzstatic.com/a.jpg/600x600bb.jpg')
    expect(mocks.fetchJson).toHaveBeenCalledTimes(1)
    expect(mocks.fetchJson).toHaveBeenCalledWith(
      'https://itunes.apple.com/lookup?id=1537418083&country=jp'
    )
    expect(mocks.cacheSet).toHaveBeenCalledWith(
      'music:cover:7',
      { url },
      { ttlSeconds: CacheTtl.VeryLong }
    )
  })

  it('falls back to Spotify oEmbed, then to an iTunes search', async () => {
    mocks.findStreamsByMusicId.mockResolvedValue([apple, spotify])
    mocks.fetchJson
      .mockResolvedValueOnce({ results: [] })
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({ results: [{ artworkUrl100: ARTWORK }] })

    const url = await musicCoverService.resolveCoverUrl(7)

    expect(mocks.fetchJson.mock.calls.map(([target]) => target)).toEqual([
      'https://itunes.apple.com/lookup?id=1537418083&country=jp',
      'https://open.spotify.com/oembed?url=https%3A%2F%2Fopen.spotify.com%2Ftrack%2Fabc',
      'https://itunes.apple.com/search?term=Uso+SID&entity=song&limit=1&country=jp',
    ])
    expect(url).toBe('https://is1-ssl.mzstatic.com/a.jpg/600x600bb.jpg')
  })

  it('remembers a cover that no source has, for a day', async () => {
    expect(await musicCoverService.resolveCoverUrl(7)).toBeUndefined()
    expect(mocks.cacheSet).toHaveBeenCalledWith(
      'music:cover:7',
      { url: null },
      { ttlSeconds: CacheTtl.Long }
    )
  })

  it('returns undefined for an unknown music id without caching', async () => {
    mocks.getMusicById.mockResolvedValue(undefined)

    expect(await musicCoverService.resolveCoverUrl(404)).toBeUndefined()
    expect(mocks.fetchJson).not.toHaveBeenCalled()
    expect(mocks.cacheSet).not.toHaveBeenCalled()
  })
})
