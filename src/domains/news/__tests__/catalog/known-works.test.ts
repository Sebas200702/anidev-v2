import { describe, expect, it, vi } from 'vitest'
import { bodyPieces } from '@news/components/article-body/blocks'
import { newsSectionService } from '@news/services/news-sections'

vi.mock('@config/env', () => ({ env: { NODE_ENV: 'test' } }))
const fake = vi.hoisted(() => ({ credits: vi.fn() }))
vi.mock('@people/services/person', () => ({
  personService: { getCredits: fake.credits },
}))
vi.mock('@anime/services/anime-full', () => ({ animeFullService: {} }))
vi.mock('@manga/services/manga-detail', () => ({ mangaDetailsService: {} }))
vi.mock('@news/services/news-sections/anime', () => ({ animeSection: vi.fn() }))

const work = (malId: number, title: string, score: number) => ({
  medium: 'manga',
  malId,
  title,
  titleEnglish: null,
  year: 1970,
  score,
})
const works = Array.from({ length: 8 }, (_, i) =>
  work(i + 1, `Work ${i}`, 9 - i)
)
fake.credits.mockImplementation(async (_, { medium }) => ({
  value: { list: medium === 'manga' ? works : [] },
}))
const signals = [{ events: ['death'], about: ['knownFor|Work 7'] }]
const staff = { type: 'staff' as const, id: 4735 }
const body = [{ type: 'paragraph' as const, text: 'x' }]

describe('known works of an author who died', () => {
  it('lists six, those the news names first, with covers', async () => {
    const { works: section } = await newsSectionService.get(staff, body, {
      signals,
      isObituary: true,
    })
    expect(section?.rows?.map((row) => row.name)).toEqual([
      'Work 7',
      'Work 0',
      'Work 1',
      'Work 2',
      'Work 3',
      'Work 4',
    ])
    expect(section?.rows?.[0].href).toBe('/manga/8/work-7')
    expect(section?.rows?.[0].image).toMatch(/^\/media\/manga\/8\/cover/)
  })

  it('prints them after the text, with no block stored', () => {
    const pieces = bodyPieces(body, [], { works: { rows: [] } })
    expect(pieces.at(-1)).toMatchObject({ type: 'section', from: -1 })
  })

  it('is only for an obituary', async () => {
    const found = await newsSectionService.get(staff, body, { signals: [] })
    expect(found).toEqual({})
  })
})
