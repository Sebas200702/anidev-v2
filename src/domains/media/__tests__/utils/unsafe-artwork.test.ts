/**
 * Blocked artwork: the list, the pools, the galleries and the signature.
 *
 * @module domains/media/__tests__/utils/unsafe-artwork
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent', APP_BASE_URL: 'http://x' },
}))
const rows = vi.hoisted(() => ({ one: vi.fn(), many: vi.fn() }))
vi.mock('@media/repositories/anime-media', () => ({
  animeMediaRepository: {
    getMediaByAnimeId: rows.one,
    getMediaByAnimeIds: rows.many,
    getMediaByEntityAndType: rows.one,
  },
}))
vi.mock('@lib/cache', () => ({ cacheGet: vi.fn(), cacheSet: vi.fn() }))

import { buildArtworkPool, pickBestAsset } from '@anime/mappers/anime-carousel'
import { mapEntityGallery } from '@media/mappers/entity-gallery'
import { rememberAssetSignature } from '@media/services/asset-signature/store'
import {
  getAnimeMedia,
  getAnimeMediaByIds,
} from '@media/services/get-anime-media'
import { resolveMediaCandidates } from '@media/services/resolve-media'
import { MediaEntity, MediaSize, MediaType } from '@media/types/media-types'
import {
  isUnsafeArtworkUrl,
  UNSAFE_ARTWORK_SRC_PATTERN,
} from '@media/utils/unsafe-artwork'
import { toPictureTag } from '@media/utils/picture-tag'

const HOST = 'https://artworks.thetvdb.com/banners/v4/series/303867/clearart'
const BLOCKED = ['611c130a727cb', '611c130d7d6e0', '611c1311add8c'].map(
  (file) => `${HOST}/${file}.png`
)
const SAFE = `${HOST}/safe.png`
const row = (src: string, id: number) => ({
  id,
  animeId: 30831,
  mediaType: 'clearart',
  src,
  size: null,
})
const blocked = BLOCKED.map(row)
const mixed = [...blocked, row(SAFE, 9)]
const params = {
  entityType: MediaEntity.ANIME,
  entityId: 30831,
  mediaType: MediaType.CLEARART,
  mediaSize: MediaSize.DEFAULT,
}

beforeEach(() => vi.clearAllMocks())

describe('isUnsafeArtworkUrl', () => {
  const others = [
    SAFE,
    'https://example.com/611c130a727cb.png',
    'https://artworks.thetvdb.com/x/611c130a727cb.png.jpg',
    '/placeholder.webp',
  ]

  it('flags the listed files of that host only', () => {
    for (const src of [...BLOCKED, `${BLOCKED[0]}?s=1`])
      expect(isUnsafeArtworkUrl(src)).toBe(true)
    for (const src of others) expect(isUnsafeArtworkUrl(src)).toBe(false)
  })

  it('says the same in SQL form', () => {
    const pattern = new RegExp(UNSAFE_ARTWORK_SRC_PATTERN)
    for (const src of [...BLOCKED, `${BLOCKED[0]}?s=1`])
      expect(pattern.test(src)).toBe(true)
    for (const src of others) expect(pattern.test(src)).toBe(false)
  })
})

describe('blocked artwork', () => {
  it('never enters a pool or becomes the pick', () => {
    const min = { width: 0, height: 0 }

    expect(buildArtworkPool(30831, blocked, ['clearart'], min)).toEqual([])
    expect(pickBestAsset(blocked, 'clearart')).toBeUndefined()
    const pool = buildArtworkPool(30831, mixed, ['clearart'], min)
    expect(pool).toHaveLength(1)
    expect(pool[0]).toContain('/clearart/default/1?')
    expect(pool[0]).toContain(toPictureTag(SAFE))
  })

  it('is left out of the anime media every gallery is built from', async () => {
    rows.one.mockResolvedValue(mixed)
    rows.many.mockResolvedValue(mixed)

    expect((await getAnimeMedia(30831)).map((a) => a.src)).toEqual([SAFE])
    const byAnime = await getAnimeMediaByIds([30831])
    expect(byAnime[30831].map((a) => a.src)).toEqual([SAFE])
  })

  it('is left out of the other galleries', () => {
    expect(mapEntityGallery('character', 1, blocked)).toEqual([])
  })

  it('is no candidate of the media route', async () => {
    rows.one.mockResolvedValue(blocked)

    const found = await resolveMediaCandidates(params)

    expect(found.filter(({ src }) => isUnsafeArtworkUrl(src))).toEqual([])
  })

  it('marks a slot with nothing else as blocked', async () => {
    const all = await rememberAssetSignature(params, blocked, 0)
    const some = await rememberAssetSignature(params, mixed, 0)

    expect(all).toMatchObject({ isBlocked: true, tags: [] })
    expect(some.isBlocked).toBeUndefined()
    expect(some.tags).toEqual([toPictureTag(SAFE)])
    expect(some.hash).not.toBe(all.hash)
  })
})
