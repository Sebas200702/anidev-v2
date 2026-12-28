import { beforeEach, describe, expect, it, vi } from 'vitest'
import { findSubject } from '@news/services/subject-lookup'

vi.mock('@config/env', () => ({ env: { NODE_ENV: 'test' } }))
const fake = vi.hoisted(() => ({
  search: vi.fn(),
  credits: vi.fn(),
  candidates: vi.fn(),
}))
vi.mock('@search/tools', () => ({ searchCatalogTool: { call: fake.search } }))
vi.mock('@people/services/person', () => ({
  personService: { getCredits: fake.credits },
}))
vi.mock('@news/repositories/news-draft', () => ({
  newsDraftRepository: { readCandidates: fake.candidates },
}))

const block = (list: object[]) => `<data>\n${JSON.stringify({ list })}\n</data>`
const person = {
  name: 'Hideshi Hino',
  kind: 'person' as const,
  hints: { died: '2026-12-21', age: 80 },
}
const hino = { id: 4735, name: 'Hino, Hideshi', birthday: '1946-04-19' }

beforeEach(() => {
  vi.resetAllMocks()
  fake.search.mockResolvedValue(block([]))
  fake.credits.mockResolvedValue({ value: { list: [] } })
  fake.candidates.mockResolvedValue({ found: [], kin: [] })
})

const found = { type: 'staff', id: 4735, name: 'Hino, Hideshi', year: 1946 }

describe('findSubject', () => {
  it('is sure of one whole name with a second fact', async () => {
    fake.search.mockResolvedValue(block([hino, { id: 2, name: 'Hino, Ai' }]))
    expect(await findSubject(person)).toEqual([{ ...found, match: 'sure' }])
  })

  it('takes a known work of their credits as the second fact', async () => {
    fake.search.mockResolvedValue(block([{ id: 4735, name: hino.name }]))
    fake.credits.mockResolvedValue({
      value: { list: [{ title: 'Jigokuhen', titleEnglish: null }] },
    })
    const hints = { knownFor: ['Jigokuhen'] }
    const [match] = await findSubject({ ...person, hints })
    expect(match.match).toBe('sure')
  })

  it('finds one with nothing to back it as possible', async () => {
    fake.search.mockResolvedValue(block([{ id: 4735, name: hino.name }]))
    expect((await findSubject(person))[0].match).toBe('possible')
  })

  it('returns every namesake, none of them sure', async () => {
    fake.search.mockResolvedValue(block([hino, { ...hino, id: 9 }]))
    const all = await findSubject(person)
    expect(all.map((m) => [m.id, m.match])).toEqual([
      [4735, 'possible'],
      [9, 'possible'],
    ])
  })

  it('never takes a part of a name', async () => {
    fake.search.mockResolvedValue(block([{ id: 2, name: 'Hino, Hide' }]))
    expect(await findSubject(person)).toEqual([])
  })

  it('ignores long vowels and marks', async () => {
    fake.search.mockImplementation(async ({ query }) =>
      block(query === 'kato' ? [{ id: 3, name: 'Katou, Yuuji' }] : [])
    )
    const all = await findSubject({ name: 'Yūji Katō', kind: 'person' })
    expect(all.map((m) => m.id)).toEqual([3])
  })

  it('takes a work only by its whole title or synonym, never as sure', async () => {
    fake.search.mockImplementation(async ({ catalog }) =>
      block(catalog === 'anime' ? [{ id: 1 }, { id: 2 }] : [])
    )
    const entry = { type: 'anime', title: 'Rukku Bakku', titles: ['Look Back'] }
    fake.candidates.mockResolvedValue({
      found: [
        { ...entry, id: 1, start: '2024-06-28' },
        { ...entry, id: 2, titles: ['Look Back Again'] },
      ],
    })
    expect(await findSubject({ name: 'Look Back', kind: 'work' })).toEqual([
      {
        type: 'anime',
        id: 1,
        name: 'Rukku Bakku',
        year: 2024,
        match: 'possible',
      },
    ])
  })
})
