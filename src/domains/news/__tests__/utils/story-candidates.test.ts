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

  it('are none without any', () => {
    expect(chooseCandidate(news('ending'), [], [], [])).toBeNull()
  })
})
