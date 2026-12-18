import { beforeEach, describe, expect, it, vi } from 'vitest'

const cache = await vi.hoisted(() =>
  import('@/test-utils/cache-store-mock').then((m) => m.computeOnlyCacheStore())
)
vi.mock('@lib/cache/cache-primitives', () => cache.primitives)
vi.mock('@lib/cache/cache-store', () => cache.store)

const m = vi.hoisted(() => ({ getPositionCredits: vi.fn() }))
vi.mock('@people/repositories/person-position-credits', () => ({
  personPositionCreditsRepository: { getPositionCredits: m.getPositionCredits },
}))

import { personPositionService } from '@people/services/person-position'

beforeEach(() => {
  vi.clearAllMocks()
  m.getPositionCredits.mockResolvedValue([
    {
      medium: 'anime',
      malId: 7,
      title: 'Naruto',
      year: 2002,
      score: 8,
      positions: ['Theme Song Performance'],
    },
  ])
})

describe('personPositionService.getCredits', () => {
  it('maps the works holding one position into credits with an image', async () => {
    const { value } = await personPositionService.getCredits(
      65,
      'Theme Song Performance',
      24,
      48
    )
    expect(m.getPositionCredits).toHaveBeenCalledWith(
      65,
      'Theme Song Performance',
      24,
      48
    )
    expect(value[0]).toMatchObject({
      malId: 7,
      medium: 'anime',
      title: 'Naruto',
    })
    expect(value[0].imageUrl).toContain('7')
  })
})
