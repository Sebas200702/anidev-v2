/**
 * Tests for {@link animeListService}.
 *
 * @module domains/anime/__tests__/services/anime-list-service
 * @remarks
 * Exercises the compute pipeline in isolation ({@link withStaleCache} mocked to run `compute`).
 * Covers the fail-closed `parentalVariant: 'safe'` floor, repository fan-out, and card mapping.
 * Follows the repo TDD/unit-test layout.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { listRepo } from '@anime/__tests__/helpers/anime-list-service-env'

await vi.hoisted(
  () => import('@anime/__tests__/helpers/anime-list-service-env')
)
const { getAnimeList, getAnimeListCount } = listRepo

const { mapCards } = vi.hoisted(() => ({ mapCards: vi.fn() }))
vi.mock('@anime/mappers/anime-card', () => ({
  mapAnimeListToCards: mapCards,
}))

import { animeListService } from '@anime/services/anime-list'

describe('animeListService.getAnimeList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('forces the safe parental variant and maps rows to cards', async () => {
    getAnimeList.mockResolvedValue([{ malId: 1 }])
    getAnimeListCount.mockResolvedValue(1)
    mapCards.mockReturnValue(['card'])

    const { value } = await animeListService.getAnimeList({
      page: '1',
    } as never)

    expect(getAnimeList).toHaveBeenCalledWith(
      expect.objectContaining({ parentalVariant: 'safe', mapped: true })
    )
    expect(mapCards).toHaveBeenCalledWith({ animeList: [{ malId: 1 }] })
    expect(value).toEqual({ list: ['card'], total: 1 })
  })
})
