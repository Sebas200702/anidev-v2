/**
 * Unit tests for the home shelves composition.
 *
 * @module domains/search/__tests__/services/home-shelves-service
 */
import { describe, expect, it, vi } from 'vitest'

const shelf = (kind: string) => async (_: unknown, used: Set<string>) => ({
  kind,
  used,
  items: [1],
})
const anime = vi.fn(shelf('anime'))
const manga = vi.fn(async () => {
  throw new Error('down')
})
const music = vi.fn(shelf('music'))

vi.mock('@anime/services/anime-shelf', () => ({
  animeShelfService: { getShelf: anime },
}))
vi.mock('@manga/services/manga-shelf', () => ({
  mangaShelfService: { getShelf: manga },
}))
vi.mock('@music/services/music-shelf', () => ({
  musicShelfService: { getShelf: music },
}))

const { homeShelvesService } = await import('@search/services/home-shelves')

describe('homeShelvesService.getShelves', () => {
  it('loads the layout, sharing drawn themes per catalog and dropping failures', async () => {
    const shelves = (await homeShelvesService.getShelves()) as never as {
      kind: string
      used: Set<string>
    }[]

    expect(shelves.map(({ kind }) => kind)).toEqual(['anime', 'anime', 'music'])
    expect(shelves[0].used).toBe(shelves[1].used)
    expect(shelves[2].used).not.toBe(shelves[0].used)
  })

  it('tells each loaded shelf its slot in the layout, so a failed one leaves a gap', async () => {
    const shelves = (await homeShelvesService.getShelves()) as never as {
      slot: number
    }[]

    expect(shelves.map(({ slot }) => slot)).toEqual([0, 2, 3])
  })
})
