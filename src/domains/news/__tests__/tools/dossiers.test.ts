import { beforeEach, describe, expect, it, vi } from 'vitest'
import { checkFactsTool, personDossierTool, workDossierTool } from '@news/tools'

const fake = vi.hoisted(() => ({
  lookup: vi.fn(),
  search: vi.fn(),
  staff: vi.fn(),
  full: vi.fn(),
  context: vi.fn(),
  manga: vi.fn(),
  profile: vi.fn(),
  credits: vi.fn(),
  voices: vi.fn(),
}))
vi.mock('@config/env', () => ({ env: {} }))
vi.mock('@news/services/subject-lookup', () => ({ findSubject: fake.lookup }))
vi.mock('@search/tools', () => ({ searchCatalogTool: { call: fake.search } }))
vi.mock('@people/tools', () => ({ staffByIdTool: { call: fake.staff } }))
vi.mock('@anime/services/anime-full', () => ({
  animeFullService: { getAnimeFullByMalId: fake.full },
}))
vi.mock('@news/services/story-context', () => ({ storyContext: fake.context }))
vi.mock('@manga/services/manga-detail', () => ({
  mangaDetailsService: { getMangaDetails: fake.manga },
}))
vi.mock('@anime/services/anime-characters', () => ({
  animeCharacterService: {},
}))
vi.mock('@anime/services/anime-staff', () => ({ animeStaffService: {} }))
vi.mock('@manga/services/manga-page', () => ({ mangaPageService: {} }))
vi.mock('@people/services/character', () => ({ characterService: {} }))
vi.mock('@people/services/person', () => ({
  personService: {
    getProfile: fake.profile,
    getCredits: fake.credits,
    getVoices: fake.voices,
  },
}))

const block = (value: object) => `<data>\n${JSON.stringify(value)}\n</data>`
const lines = (answer: string) => answer.split('\n').slice(1, -1)
const page = (list: object[]) => ({ value: { list, total: list.length } })

beforeEach(() => {
  vi.resetAllMocks()
  fake.lookup.mockResolvedValue([])
  fake.search.mockResolvedValue(block({ list: [] }))
  fake.staff.mockResolvedValue(block({ malId: 4735 }))
  fake.credits.mockResolvedValue(page([]))
  fake.voices.mockResolvedValue(page([]))
})

describe('work_dossier', () => {
  it('leaves out what an upcoming entry does not have yet', async () => {
    fake.full.mockResolvedValue({
      value: {
        title: 'Moon Fox',
        titles: [{ title: 'Tsuki', type: 'japanese' }],
        status: 'Not yet aired',
        airedFrom: null,
        airedTo: null,
        episodes: 1,
        producers: [{ malId: 1, name: 'Studio Kite', role: 'studio' }],
      },
    })
    fake.context.mockResolvedValue({
      name: 'Moon Fox',
      synopsis: 'A fox lives on the moon.',
      format: 'TV',
      studios: ['Studio Kite'],
      source: 'Manga',
      sourceTitle: 'Moon Fox',
      previous: [],
      announced: null,
      cast: [{ character: 'Aoi, Rin', actor: 'Tano, Yui' }],
      staff: [{ role: 'Director', name: 'Mori, Ken' }],
      holds: { songs: [], titles: [] },
    })
    const answer = await workDossierTool.call({ type: 'anime', id: 7 })
    expect(answer).not.toContain('episodes')
    expect(lines(answer)).toEqual(
      expect.arrayContaining([
        'studios: Studio Kite',
        'staff: Director Ken Mori',
        'cast: Rin Aoi: Yui Tano',
        'premise: A fox lives on the moon.',
      ])
    )
  })

  it('reads a hidden entry as missing', async () => {
    fake.full.mockRejectedValue(new Error('hidden'))
    const answer = await workDossierTool.call({ type: 'anime', id: 7 })
    expect(answer).toContain('unavailable')
  })
})

describe('person_dossier', () => {
  it('gives at most 8 works, the best scored first', async () => {
    fake.profile.mockResolvedValue({
      value: {
        name: 'Hino, Hideshi',
        birthday: '1946-04-19',
        notableWorks: { cards: [] },
      },
    })
    const works = Array.from({ length: 12 }, (_, i) => ({
      medium: 'manga',
      malId: i + 1,
      title: `Work ${i + 1}`,
      year: 1970 + i,
      score: i,
      positions: ['Story', 'Art'],
    }))
    fake.credits.mockImplementation(async (_, { medium }) =>
      page(medium === 'manga' ? works : [])
    )
    const answer = lines(await personDossierTool.call({ id: 4735 }))
    expect(answer[0]).toBe('name: Hideshi Hino, born 1946-04-19')
    expect(answer).toHaveLength(9)
    expect(answer[1]).toBe('work: manga 12 Work 12 (1981), Story, Art')
  })

  it('keeps the parental floor of staff_by_id', async () => {
    fake.staff.mockResolvedValue(block({ error: 'not-found' }))
    expect(await personDossierTool.call({ id: 9 })).toContain('unavailable')
    expect(fake.profile).not.toHaveBeenCalled()
  })
})

describe('check_facts', () => {
  it('takes 12 facts at most and a closed list of relations', async () => {
    const subject = { type: 'anime', id: 7 }
    const fact = { relation: 'studio', value: 'x' }
    const many = { subject, facts: Array.from({ length: 13 }, () => fact) }
    const odd = { subject, facts: [{ relation: 'likes', value: 'x' }] }
    expect(await checkFactsTool.call(many)).toContain('invalid-input')
    expect(await checkFactsTool.call(odd)).toContain('invalid-input')
  })
})
