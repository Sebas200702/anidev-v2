/**
 * Tests for {@link resolveMedia}.
 *
 * @module domains/media/__tests__/services/resolve-media
 * @remarks
 * Covers the happy path (returns the indexed asset) and the placeholder fallback when no asset
 * matches. Repository access and the asset mappers are mocked. Follows the repo TDD/unit-test
 * layout.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MediaEntity, MediaSize, MediaType } from '@media/types'

vi.mock('@media/config', () => ({
  mediaServiceConfig: {
    defaultPlaceholderUrl: 'http://localhost/placeholder.webp',
  },
}))

const { resolveAssets, mapFiltered, mapIndexed } = vi.hoisted(() => ({
  resolveAssets: vi.fn(),
  mapFiltered: vi.fn(),
  mapIndexed: vi.fn(),
}))

vi.mock('@media/services/resolve-media-assets', () => ({
  resolveMediaAssets: resolveAssets,
}))
vi.mock('@media/mappers/media-assets', () => ({
  mapFilteredMediaAssets: mapFiltered,
  mapIndexedMediaAsset: mapIndexed,
}))

import {
  resolveMedia,
  resolveMediaCandidates,
} from '@media/services/resolve-media'

const path = {
  entityType: MediaEntity.ANIME,
  entityId: 1,
  mediaType: MediaType.POSTER,
  mediaSize: MediaSize.LARGE,
  mediaId: 1,
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('resolveMedia', () => {
  it('returns the indexed asset when one matches', async () => {
    resolveAssets.mockResolvedValue([{ id: 1 }])
    mapFiltered.mockReturnValue([{ id: 1 }])
    mapIndexed.mockReturnValue({ id: 1, src: 'real.jpg' })

    const result = await resolveMedia(path, 'myanimelist')

    expect(mapFiltered).toHaveBeenCalledWith({
      assets: [{ id: 1 }],
      mediaSize: MediaSize.LARGE,
      source: 'myanimelist',
    })
    expect(result).toEqual({ id: 1, src: 'real.jpg' })
  })

  it("returns the entity's placeholder when nothing matches", async () => {
    resolveAssets.mockResolvedValue([])
    mapFiltered.mockReturnValue([])
    mapIndexed.mockReturnValue(undefined)

    const result = await resolveMedia(path)

    expect(result).toEqual({
      id: 0,
      mediaType: 'poster',
      src: '/placeholders/anime-poster.svg',
      size: MediaSize.LARGE,
    })
  })
})

describe('resolveMediaCandidates', () => {
  it('lists the indexed asset first, then the other filtered assets once per src', async () => {
    const first = { id: 1, src: 'a.jpg' }
    const picked = { id: 2, src: 'b.jpg' }
    const repeated = { id: 3, src: 'b.jpg' }
    const last = { id: 4, src: 'c.jpg' }
    resolveAssets.mockResolvedValue([first, picked, repeated, last])
    mapFiltered.mockReturnValue([first, picked, repeated, last])
    mapIndexed.mockReturnValue(picked)

    const result = await resolveMediaCandidates(path)

    expect(result).toEqual([picked, first, last])
  })

  it('appends the assets the source filter left out as last resort', async () => {
    const tvdb = { id: 1, src: 'https://artworks.thetvdb.com/a.png' }
    const custom = { id: 2, src: 'https://commons.wikimedia.org/b.png' }
    resolveAssets.mockResolvedValue([tvdb, custom])
    mapFiltered.mockReturnValue([custom])
    mapIndexed.mockReturnValue(custom)

    const result = await resolveMediaCandidates(path, 'custom')

    expect(result).toEqual([custom, tvdb])
  })

  it('returns only the placeholder when nothing matches', async () => {
    resolveAssets.mockResolvedValue([])
    mapFiltered.mockReturnValue([])
    mapIndexed.mockReturnValue(undefined)

    const result = await resolveMediaCandidates(path)

    expect(result).toEqual([
      expect.objectContaining({ src: '/placeholders/anime-poster.svg' }),
    ])
  })
})
