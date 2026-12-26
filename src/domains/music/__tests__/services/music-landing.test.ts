import { beforeEach, describe, expect, it, vi } from 'vitest'
import { musicLandingService } from '@music/services/music-landing'

const repo = vi.hoisted(() => ({
  findTop: vi.fn(),
  findSeason: vi.fn(),
  findByAnime: vi.fn(),
  findYears: vi.fn(),
  findRows: vi.fn(),
}))

vi.mock('@music/repositories/music-landing/repository', () => ({
  musicLandingRepository: repo,
}))
vi.mock('@music/cache/music-landing/cache', () => ({
  musicLandingCache: { wrap: (_: string, load: () => unknown) => load() },
}))
vi.mock('@music/services/music-list/to-cards', () => ({
  toCards: async (rows: { id: number }[]) =>
    rows.map(({ id }) => ({ id, title: `song ${id}` })),
}))
vi.mock('@music/services/music-list/service', () => ({ musicListService: {} }))

beforeEach(() => {
  repo.findTop.mockImplementation(async (type: string) =>
    type === 'OP' ? [{ id: 2 }, { id: 1 }] : [{ id: 3 }]
  )
  repo.findSeason.mockResolvedValue([{ id: 1 }])
  repo.findByAnime.mockResolvedValue([
    { animeId: 9, title: 'Nine', total: 5, id: 1, type: 'OP', number: 1 },
    { animeId: 9, title: 'Nine', total: 5, id: 3, type: 'ED', number: 1 },
  ])
  repo.findYears.mockResolvedValue([
    { year: 2026, total: 4, leadId: 2 },
    { year: 2025, total: 1, leadId: null },
  ])
  repo.findRows.mockImplementation(async (ids: number[]) =>
    [...ids].sort().map((id) => ({ id }))
  )
})

describe('musicLandingService.getLanding', () => {
  it('loads each song once and keeps the order of every list', async () => {
    const landing = await musicLandingService.getLanding('fall', 2026)

    expect(repo.findRows).toHaveBeenCalledWith([2, 1, 3])
    expect(repo.findSeason).toHaveBeenCalledWith('fall', 2026, 12)
    expect(landing.openings.map((song) => song.id)).toEqual([2, 1])
    expect(landing.anime).toEqual([
      expect.objectContaining({
        malId: 9,
        total: 5,
        themes: [
          { label: 'OP 1', song: { id: 1, title: 'song 1' } },
          { label: 'ED 1', song: { id: 3, title: 'song 3' } },
        ],
      }),
    ])
    expect(landing.years.map(({ year, lead }) => [year, lead?.id])).toEqual([
      [2026, 2],
      [2025, undefined],
    ])
  })
})
