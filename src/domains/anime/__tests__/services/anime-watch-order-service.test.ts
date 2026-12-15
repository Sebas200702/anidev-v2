/**
 * Tests for {@link animeWatchOrderService}.
 *
 * @module domains/anime/__tests__/services/anime-watch-order-service
 * @remarks
 * A franchise needs at least two entries to have an order worth showing; a
 * standalone title yields `[]`, which hides the component.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
vi.mock('@media/mappers/media-url', () => ({
  buildMediaUrl: ({ entity_id }: { entity_id: number }) =>
    `/media/anime/${entity_id}`,
}))

const { getSequelChain } = vi.hoisted(() => ({ getSequelChain: vi.fn() }))
vi.mock('@anime/repositories/anime-watch-order', () => ({
  animeWatchOrderRepository: { getSequelChain },
}))

const { animeWatchOrderService } = await import(
  '@anime/services/anime-watch-order'
)

const row = (malId: number, year: number) => ({
  malId,
  title: `Anime ${malId}`,
  titleEnglish: null,
  type: 'TV',
  episodes: 12,
  status: 'Finished Airing',
  year,
  season: 'fall',
  airedFrom: null,
})

beforeEach(() => {
  vi.clearAllMocks()
})

describe('animeWatchOrderService.getWatchOrder', () => {
  it('returns the chain in repository order with the current entry marked', async () => {
    getSequelChain.mockResolvedValue([row(1, 2013), row(2, 2017), row(3, 2019)])

    const entries = await animeWatchOrderService.getWatchOrder(2)

    expect(getSequelChain).toHaveBeenCalledWith(2)
    expect(
      entries.map(({ malId, position, isCurrent }) => [
        malId,
        position,
        isCurrent,
      ])
    ).toEqual([
      [1, 1, false],
      [2, 2, true],
      [3, 3, false],
    ])
  })

  it('returns [] for a standalone title', async () => {
    getSequelChain.mockResolvedValue([row(1, 2013)])
    expect(await animeWatchOrderService.getWatchOrder(1)).toEqual([])
  })

  it('returns [] when the current title is not in the chain', async () => {
    // e.g. the current title sits under the parental floor
    getSequelChain.mockResolvedValue([row(1, 2013), row(3, 2019)])
    expect(await animeWatchOrderService.getWatchOrder(2)).toEqual([])
  })

  it('propagates repository failures to the caller', async () => {
    getSequelChain.mockRejectedValue(new Error('db down'))
    await expect(animeWatchOrderService.getWatchOrder(1)).rejects.toThrow(
      'db down'
    )
  })
})
