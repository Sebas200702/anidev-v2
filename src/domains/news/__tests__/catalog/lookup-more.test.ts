import { beforeEach, describe, expect, it, vi } from 'vitest'
import { findSubject } from '@news/services/subject-lookup'

const fake = vi.hoisted(() => ({ search: vi.fn(), credits: vi.fn() }))
vi.mock('@config/env', () => ({ env: {} }))
vi.mock('@search/tools', () => ({ searchCatalogTool: { call: fake.search } }))
vi.mock('@people/services/person', () => ({
  personService: { getCredits: fake.credits },
}))
vi.mock('@news/repositories/news-draft', () => ({ newsDraftRepository: {} }))

const block = (list: object[]) => `<data>\n${JSON.stringify({ list })}\n</data>`
const hino = { id: 4735, name: 'Hino, Hideshi' }

beforeEach(() => {
  vi.resetAllMocks()
  fake.search.mockResolvedValue(block([hino]))
  fake.credits.mockResolvedValue({ value: { list: [] } })
})

const backedBy = async (title: string, knownFor: string) => {
  fake.credits.mockResolvedValue({
    value: { list: [{ title, titleEnglish: null }] },
  })
  const query = { name: 'Hideshi Hino', kind: 'person' as const }
  const [match] = await findSubject({
    ...query,
    hints: { knownFor: [knownFor] },
  })
  return match.match
}

describe('a known work without its subtitle', () => {
  it.each([
    ['Jigokuhen: Aru Jigoku Eshi no Kokuhaku', 'Jigokuhen'],
    ['Jigokuhen - Aru Jigoku Eshi', 'Jigokuhen'],
    ['Jigokuhen -Kokuhaku-', 'Jigokuhen'],
  ])('backs the person: %s', async (title, known) => {
    expect(await backedBy(title, known)).toBe('sure')
  })

  it.each([
    ['Akira: The Story', 'Akira'],
    ['Jigokuhen: Aru Jigoku Eshi', 'Jigoku'],
    ['Jigokuhen Gaiden', 'Jigokuhen'],
    ['Hyakuman-nen Kitan', 'Hyakuman'],
    ['Aru Eshi: Jigokuhen', 'Jigokuhen'],
  ])('takes no part of %s as %s', async (title, known) => {
    expect(await backedBy(title, known)).toBe('possible')
  })
})

describe('characters', () => {
  const list = [
    { id: 3, name: 'Aoi, Rin', work: 'Night Bus' },
    { id: 4, name: 'Aoi, Rina' },
  ]

  it('takes a whole name, sure by its work', async () => {
    fake.search.mockResolvedValue(block(list))
    const found = await findSubject({
      name: 'Rin Aoi',
      kind: 'character',
      hints: { knownFor: ['Night Bus'] },
    })
    expect(found).toEqual([
      { type: 'character', id: 3, name: 'Aoi, Rin', year: null, match: 'sure' },
    ])
    expect(fake.search.mock.calls[0][0].catalog).toBe('characters')
  })

  it('is only possible with no work or with two of the name', async () => {
    fake.search.mockResolvedValue(block([list[0], { ...list[0], id: 9 }]))
    const found = await findSubject({
      name: 'Rin Aoi',
      kind: 'character',
      hints: { knownFor: ['Night Bus'] },
    })
    expect(found.map((m) => m.match)).toEqual(['possible', 'possible'])
  })
})
