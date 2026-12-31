import { beforeEach, describe, expect, it, vi } from 'vitest'
import { entryChoice } from '@news/services/review/entry'
import { toOptions } from '@news/components/review-pickers/entry-options'

const fake = vi.hoisted(() => ({ links: vi.fn(), subject: vi.fn() }))
vi.mock('@news/repositories/news-review', () => ({
  newsReviewRepository: { readLinks: fake.links },
}))
vi.mock('@news/services/news-subjects', () => ({
  newsSubjectService: { get: fake.subject },
}))

const staff = { type: 'staff' as const, id: 4735 }

beforeEach(() => {
  fake.links.mockResolvedValue([])
})

describe('entryChoice', () => {
  it('takes a catalog entry the story did not link', async () => {
    fake.subject.mockResolvedValue({ name: 'Hino, Hideshi' })
    expect(await entryChoice(19, staff)).toEqual({ link: { entry: staff } })
  })

  it('refuses one that is missing or hidden', async () => {
    fake.subject.mockResolvedValue(null)
    expect(await entryChoice(19, staff)).toBeNull()
  })

  it('refuses a kind the picker does not search', async () => {
    fake.subject.mockResolvedValue({ name: 'x' })
    expect(await entryChoice(19, { type: 'music', id: 1 })).toBeNull()
  })
})

describe('the options of the picker', () => {
  it('show picture, type and year of each result', () => {
    const work = { malId: 1, title: 'W', type: 'Manga', year: 1970 }
    expect(toOptions('manga', [{ ...work, imageUrl: '/a' }])).toEqual([
      { value: 'manga:1', name: 'W', meta: 'Manga · 1970', image: '/a' },
    ])
    const person = { malId: 2, name: 'N', birthday: '1946-04-19' }
    expect(toOptions('staff', [person])).toEqual([
      { value: 'staff:2', name: 'N', meta: 'Person · born 1946', image: '' },
    ])
  })
})
