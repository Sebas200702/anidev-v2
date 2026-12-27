/** Failures of the first real trial, with invented sentences. */
import { describe, expect, it } from 'vitest'
import { meaningFlags } from '@news/utils/news-meaning'
import type { Claim } from '@news/utils/story-input'

const story = {
  season: '2',
  events: ['new-season' as const],
  relation: null,
  work: 'Foo',
  eventName: null,
  claims: [] as Claim[],
  catalogDates: [],
  sourceNames: ['MyAnimeList'],
  input: { catalog: [] } as never,
  dates: [
    { role: 'premiere' as const, value: '2027', subject: 'Foo season 2' },
    {
      role: 'announcement' as const,
      value: '--12-23',
      subject: 'Foo season 2',
    },
  ],
}
const flags = (text: string, over = {}) =>
  meaningFlags({ ...story, ...over }, text, 0).map((flag) => flag.text)

describe('meaningFlags', () => {
  it.each([
    'Season 2 premieres in 2027.',
    'The second season was announced on December 23.',
    'Foo returns with a 2nd season.',
  ])('accepts "%s"', (text) => {
    expect(flags(text)).toEqual([])
  })

  it.each([
    ['Season 2 premieres on January 5, 2027.', 'January 5, 2027'],
    ['It premieres on December 23.', 'December 23'],
    ['A trailer was released on April 28, 2027.', 'April 28, 2027'],
    ['The announcement was on December 23, 2026.', 'December 23, 2026'],
    ['Season 2 arrives in spring 2027.', 'spring 2027'],
    ['Season 3 premieres in 2027.', 'Season 3'],
    ['MyAnimeList announced the news.', 'MyAnimeList'],
  ])('doubts "%s"', (text, quote) => {
    expect(flags(text)).toContain(quote)
  })
})

const claim = (over: object) =>
  ({ kind: 'cast', novelty: 'new', outlets: ['A'], ...over }) as Claim

describe('what the facts do not say', () => {
  const old = claim({ text: 'Vera: Emi Oka', novelty: 'background' })

  it.each([
    'Emi Oka joins the cast as Vera.',
    'The cast features Emi Oka.',
    'It was already announced that Emi Oka joins.',
  ])('flags a known fact told as news: "%s"', (text) => {
    expect(flags(text, { claims: [old] })).toContain('Emi Oka')
  })

  it('accepts it when the sentence says it is known', () => {
    const text = 'Emi Oka was previously announced as Vera.'
    expect(flags(text, { claims: [old] })).toEqual([])
  })

  it('takes a plural only with two facts', () => {
    const one = claim({ text: 'Vera: Emi Oka' })
    const two = [one, claim({ text: 'Otto: Jiro Abe' })]
    const text = 'New cast members were announced.'
    expect(flags(text, { claims: [one] })).toEqual(['cast members'])
    expect(flags(text, { claims: two })).toEqual([])
  })

  it.each([
    ['It is connected to another work.', 'connected to'],
    ['The sequel was announced.', 'sequel'],
    ['The upcoming season has a trailer.', 'upcoming season'],
    ['The premiere date was revealed.', 'premiere date'],
    ['A new trailer was released.', 'new trailer'],
  ])('wants a fact behind "%s"', (text, found) => {
    const bare = { events: ['trailer'], season: null, dates: [] }
    expect(flags(text, bare)).toEqual([found])
  })

  it('accepts the relation and the season a headline gives', () => {
    expect(flags('A sequel was announced.', { relation: 'sequel' })).toEqual([])
    expect(flags('A new season was announced.')).toEqual([])
  })
})
