import { describe, expect, it } from 'vitest'
import { catalogSubject, isBacked } from '@news/utils/story-candidates'

const signal = (facts: object) => ({
  sourceName: 'Anime News Network',
  title: 'x',
  facts: { labelled: true, language: 'en', ...facts },
})
const death = signal({
  events: ['death'],
  eventWork: 'Hideshi Hino',
  about: ['died|2026-12-21', 'age|80', 'knownFor|Zouroku no Kibyou'],
})
const hino = {
  kind: 'person' as const,
  names: ['Hideshi Hino'],
  died: '2026-12-21',
  age: 80,
  knownFor: ['Zouroku no Kibyou'],
}

describe('catalogSubject', () => {
  it('reads a death as news about a person', () => {
    expect(catalogSubject([death], 'obituary')).toEqual(hino)
  })

  it('reads any other news as about its work', () => {
    const film = signal({ events: ['film'], eventWork: 'Look Back' })
    expect(catalogSubject([film], 'announcement')).toEqual({
      kind: 'work',
      names: ['Look Back'],
    })
  })

  it('has nothing to look up without a name', () => {
    expect(catalogSubject([signal({})], 'announcement')).toBeNull()
  })
})

describe('isBacked', () => {
  const nobody = { birth: null, works: [] }

  it('takes the age at death the birth date gives', () => {
    expect(isBacked(hino, { birth: '1946-04-19', works: [] })).toBe(true)
  })

  it('takes a known work of their credits', () => {
    const works = ['Zouroku no Kibyou']
    expect(isBacked(hino, { birth: null, works })).toBe(true)
  })

  it('needs a second fact', () => {
    expect(isBacked(hino, nobody)).toBe(false)
  })

  it('is not backed when the age says otherwise', () => {
    const works = ['Zouroku no Kibyou']
    expect(isBacked(hino, { birth: '1970-01-01', works })).toBe(false)
  })
})
