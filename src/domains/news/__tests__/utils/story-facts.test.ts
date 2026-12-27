import { describe, expect, it } from 'vitest'
import { newsDoubts } from '@news/utils/news-doubts'
import { meaningFlags } from '@news/utils/news-meaning'
import {
  buildStoryInput,
  type CatalogContext,
  hasKeyFact,
} from '@news/utils/story-input'
import { material, signal } from './story-material'

const texts = (items: { text: string }[]) => items.map((item) => item.text)
const news = (facts: object, sourceName?: string) =>
  signal({
    ...(sourceName && { sourceName }),
    facts: { events: ['trailer'], eventWork: 'Foo', ...facts },
  })

const context: CatalogContext = {
  name: 'Foo',
  format: 'TV',
  studios: ['Old Studio'],
  source: 'Manga',
  sourceTitle: 'Foo Manga',
  genres: ['Action'],
  themes: [],
  demographics: [],
  previous: [
    {
      title: 'Foo',
      from: '2025-04-05',
      to: '2025-06-28',
      episodes: 12,
    },
  ],
  announced: null,
  cast: [{ character: 'Theo', actor: 'Rin Ueda' }],
  staff: [{ role: 'Original Creator', name: 'Jun Sato' }],
}

const built = (signals = [news({})], extra: Partial<CatalogContext> = {}) => {
  const base = material({ signals })
  const [first, ...rest] = base.entries
  return buildStoryInput({
    ...base,
    entries: [{ ...first, context: { ...context, ...extra } }, ...rest],
  })
}

describe('facts of a page', () => {
  it('writes each one as a labelled line', () => {
    const { input } = built([
      news({
        studio: 'PartsCraft',
        nativeTitle: '踊る家族',
        eventPart: 'part 2',
        streaming: ['Netflix|worldwide'],
        dated: ['broadcast|2027-01-07|Foo|11:30 p.m. JST'],
      }),
    ])

    expect(texts(input.facts)).toEqual(
      expect.arrayContaining([
        'Studio: PartsCraft.',
        'Native title: 踊る家族.',
        'Part: part 2.',
        'Streaming: Netflix (worldwide).',
        'Broadcast start date (Foo): January 7, 2027, 11:30 p.m. JST.',
      ])
    )
  })

  it('takes neither value when two outlets differ, and shows both', () => {
    const result = built([
      news({ studio: 'PartsCraft' }),
      news({ studio: 'MAPPA' }, 'Anime Corner'),
    ])

    expect(texts(result.input.facts).join()).not.toMatch(/PartsCraft|MAPPA/)
    expect(result.conflicts.join()).toMatch(/studio.*PartsCraft.*MAPPA/)
  })

  it('reads a long vowel as the same name', () => {
    const result = built([
      news({ cast: ['Hugo: Ryōta Suzuki'] }),
      news({ cast: ['Hugo: Ryota Suzuki'] }, 'Anime Corner'),
    ])

    expect(result.conflicts).toEqual([])
  })

  it('needs a publisher for a licence; studio news has no article', () => {
    const of = (facts: object) => hasKeyFact(built([news(facts)]))

    expect(of({ events: ['license'], licensor: 'Seven Seas' })).toBe(true)
    expect(of({ events: ['license'] })).toBe(false)
    expect(of({ events: ['business'] })).toBe(false)
  })
})

describe('catalog context', () => {
  it('is apart from the news, with full dates and episodes', () => {
    const { input } = built()

    expect(texts(input.catalog)).toEqual(
      expect.arrayContaining([
        'Studio of Foo: Old Studio.',
        'Source work: Foo Manga (manga).',
        'Earlier: Foo aired April 5, 2025 to June 28, 2025, 12 episodes.',
      ])
    )
  })

  it('is cut to about 600 tokens, news first', () => {
    const long = Array.from({ length: 20 }, (_, i) => ({
      title: `A rather long earlier title number ${i} of the franchise`,
      from: '2025-04-05',
      to: null,
      episodes: 12,
    }))
    const { input } = built([news({ studio: 'PartsCraft' })], {
      previous: long,
    })
    const lines = [...input.facts, ...input.catalog]
      .map(({ id, text }) => `${id} ${text}`)
      .join('\n')

    expect(Buffer.byteLength(lines)).toBeLessThanOrEqual(1800)
    expect(texts(input.facts)).toContain('Studio: PartsCraft.')
  })

  it('doubts a studio that contradicts the announced season', () => {
    const result = built([news({ studio: 'PartsCraft' })], {
      announced: { title: 'Foo 2', from: null, episodes: null },
    })

    expect(result.conflicts.join()).toMatch(/PartsCraft.*Old Studio/)
  })

  it('lets an earlier date be told only as past', () => {
    const story = built()
    const flags = (text: string) => meaningFlags(story, text, 0)

    expect(flags('The first season aired on April 5, 2025.')).toEqual([])
    expect(flags('It premieres on April 5, 2025.')).not.toEqual([])
  })
})

describe('the second reading', () => {
  const input = {
    draft: {
      title: 'T',
      standfirst: 'S',
      body: [
        { type: 'paragraph', text: 'P' },
        { type: 'artwork', mediaId: 1, place: 'opening' },
      ],
      composedBy: 'model',
      checkFlags: [],
    },
    type: 'trailer',
    language: 'en',
    hasSureMain: true,
    isAdult: false,
    headlineOnly: [],
    reading: { status: 'skipped' },
    isStillShown: true,
    hasFailed: false,
    isAutoOn: true,
    publishedToday: 0,
  } as Parameters<typeof newsDoubts>[0]

  it('holds an unread draft that nothing else holds', () => {
    expect(newsDoubts(input)).toEqual([{ code: 'no-reading' }])
    expect(newsDoubts({ ...input, hasSureMain: false })).toEqual([
      { code: 'no-entry' },
    ])
  })
})
