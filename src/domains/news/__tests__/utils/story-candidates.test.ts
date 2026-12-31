import { describe, expect, it } from 'vitest'
import {
  type Candidate,
  candidateRefs,
  chooseCandidate,
} from '@news/utils/story-candidates'

const entry = (over: Partial<Candidate>): Candidate => ({
  type: 'manga',
  id: 1,
  title: 'Foo',
  format: 'Manga',
  start: null,
  isUpcoming: false,
  ...over,
})
const anime = entry({ type: 'anime', id: 59711, format: 'TV' })
const novel = entry({ id: 160251, format: 'Light Novel' })
const manga = entry({ id: 176818 })
const all = [anime, novel, manga]
const news = (event: 'ending' | 'premiere', medium: string | null = null) => ({
  events: [event],
  medium,
})

describe('the candidates of a story', () => {
  it('are read once, without those the scraper refused', () => {
    expect(
      candidateRefs([
        { facts: { candidates: ['anime:1', 'manga:2', 'anime:3 or 4'] } },
        { facts: { candidates: ['anime:1', 'anime:9'], malIds: ['anime:9'] } },
        { facts: null },
      ])
    ).toEqual([
      { type: 'anime', id: 1 },
      { type: 'manga', id: 2 },
    ])
  })

  it.each([
    ['light novel', novel],
    ['manga', manga],
    ['anime', anime],
  ])('are decided by the medium: %s', (medium, { type, id }) => {
    expect(chooseCandidate(news('ending', medium), all, all, [])).toEqual({
      entry: { type, id },
    })
  })

  it('are decided by news only an anime can have', () => {
    expect(chooseCandidate(news('premiere'), all, all, [])).toEqual({
      entry: { type: 'anime', id: 59711 },
    })
  })

  it('are one when they are one franchise', () => {
    const kin: [Candidate, Candidate][] = [
      [novel, manga],
      [anime, novel],
    ]
    expect(chooseCandidate(news('ending'), all, all, kin)).toEqual({
      entry: { type: 'manga', id: 160251 },
    })
  })

  it('stay unlinked, and said so, when nothing tells them apart', () => {
    const choice = chooseCandidate(news('ending'), all, all, [[novel, manga]])
    expect(choice).toEqual({
      unclear:
        'It could be Foo (TV), or Foo (Light Novel), or Foo (Manga): the sources do not say which',
    })
  })

  it('stay unlinked when one is not in our catalog', () => {
    const refs = [novel, entry({ id: 7 })]
    expect(
      chooseCandidate(news('ending', 'light novel'), refs, [novel], [])
    ).toHaveProperty('unclear')
  })

  describe('of a season', () => {
    const tv = (id: number, start: string, title: string) =>
      entry({ type: 'anime', id, format: 'TV', start, title })
    const series = [
      tv(1, '2021-04-11', 'Tokyo Revengers'),
      tv(2, '2023-01-08', 'Tokyo Revengers: Seiya Kessen-hen'),
      tv(3, '2023-10-04', 'Tokyo Revengers: Tenjiku-hen'),
      tv(4, '2026-10-02', 'Tokyo Revengers: Santen Sensou-hen'),
    ]
    const print = entry({ id: 5, title: 'Tokyo Revengers' })
    const told = (season: string) => ({
      events: ['ending' as const],
      medium: null,
      work: 'Tokyo Revengers',
      season,
    })
    const five = [...series, print]

    it('are the last one of as many series', () => {
      expect(chooseCandidate(told('4'), five, five, [])).toEqual({
        entry: { type: 'anime', id: 4 },
      })
    })

    it('are the one that says its number, in any of its names', () => {
      const named = { ...series[1], titles: ['Tokyo Revengers Season 2'] }
      const pool = [series[0], named, series[2], print]
      expect(chooseCandidate(told('2'), pool, pool, [])).toEqual({
        entry: { type: 'anime', id: 2 },
      })
    })

    it('stay unlinked when one of them is missing', () => {
      const pool = [series[0], series[2], series[3], print]
      expect(chooseCandidate(told('4'), pool, pool, [])).toHaveProperty(
        'unclear'
      )
    })

    it('are the only anime there is, not its manga', () => {
      const first = tv(8, '2026-10-09', 'Firefly Wedding')
      const pool = [first, entry({ id: 9, title: 'Firefly Wedding' })]
      const news = { ...told('2'), work: 'Firefly Wedding' }
      expect(chooseCandidate(news, pool, pool, [])).toEqual({
        entry: { type: 'anime', id: 8 },
      })
    })
  })

  it('are the only one with the very name of the work', () => {
    const own = {
      ...anime,
      id: 3,
      title: 'Hagure Idol',
      titles: ['Booty Royale'],
    }
    const pool = [own, { ...anime, title: 'Booty' }]
    expect(
      chooseCandidate(
        { ...news('premiere'), work: 'Booty Royale' },
        pool,
        pool,
        []
      )
    ).toEqual({ entry: { type: 'anime', id: 3 } })
  })

  it('include a link too weak to use, as that of a title of one word', () => {
    expect(
      candidateRefs(
        [{ facts: { candidates: ['manga:2'] } }],
        [
          { type: 'anime', id: 1, confidence: 0.75 },
          { type: 'anime', id: 6, confidence: 1 },
        ]
      )
    ).toEqual([
      { type: 'anime', id: 1 },
      { type: 'manga', id: 2 },
    ])
  })

  it('are none without any', () => {
    expect(chooseCandidate(news('ending'), [], [], [])).toBeNull()
  })
})

describe('the work named behind its owner', () => {
  const show = (id: number, title: string, titles: string[] = []) =>
    entry({ type: 'anime', id, title, titles, format: 'TV' })
  const work = (name: string) => ({
    events: ['premiere' as const],
    medium: null,
    work: name,
  })
  const studio = show(2, 'Kyoto Animation: Ajisai-hen')
  const ruri = show(1, 'Ruri Dragon')

  it('is that entry, whatever spaces and case', () => {
    const pool = [studio, ruri]
    expect(
      chooseCandidate(work("Kyoto Animation's RuriDragon"), pool, pool, [])
    ).toEqual({ entry: { type: 'anime', id: 1 } })
  })

  it('counts a synonym', () => {
    const pool = [studio, show(3, 'Other', ['Ruri-Dragon'])]
    expect(
      chooseCandidate(work("Studio X's RuriDragon"), pool, pool, [])
    ).toEqual({ entry: { type: 'anime', id: 3 } })
  })

  it('is nobody when two entries have the name', () => {
    const pool = [studio, ruri, show(4, 'RuriDragon')]
    expect(
      chooseCandidate(work("Kyoto Animation's RuriDragon"), pool, pool, [])
    ).toHaveProperty('unclear')
  })

  it('is never the one of the studio name', () => {
    const pool = [studio, show(5, 'Kyoto Animation: Megane-hen')]
    expect(
      chooseCandidate(work("Kyoto Animation's Unknown"), pool, pool, [])
    ).toHaveProperty('unclear')
  })

  it('keeps a possessive that is part of the title', () => {
    const jojo = show(6, "JoJo's Bizarre Adventure")
    const pool = [show(7, 'Bizarre Adventure'), jojo]
    expect(
      chooseCandidate(work("JoJo's Bizarre Adventure"), pool, pool, [])
    ).toEqual({ entry: { type: 'anime', id: 6 } })
  })
})
