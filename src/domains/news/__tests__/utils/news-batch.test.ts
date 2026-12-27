import { checkNewsDraft } from '@ai/agents/news-writer/check-draft'
/** The second trial's failures, with invented names. */
import { describe, expect, it } from 'vitest'
import { animeEntry, signal } from '@news/__tests__/utils/story-material'
import { headlineDoubts } from '@news/utils/headline-support'
import { meaningFlags } from '@news/utils/news-meaning'
import { templateDraft } from '@news/utils/news-template'
import { noteOf } from '@news/utils/review-doubts'
import { factRows } from '@news/utils/review-view'
import {
  buildStoryInput,
  hasKeyFact,
  mergeFacts,
} from '@news/utils/story-input'
import type { NewsDraft } from '@news/types'

const facts = (over: object) => ({ language: 'en', eventWork: 'Foo', ...over })
const built = (over: object, entries = [animeEntry({ isMain: true })]) =>
  buildStoryInput({
    type: 'announcement',
    entries,
    signals: [signal({ title: 'Foo News', facts: facts(over) })],
  })
const story = {
  season: null,
  sourceNames: [],
  input: { catalog: [] } as never,
  headlines: [] as { source: string; title: string }[],
  dates: [{ role: 'premiere' as const, value: '2027', subject: 'Foo' }],
}
const flags = (text: string, over = {}) =>
  meaningFlags({ ...story, ...over }, text, 0).map((flag) => flag.text)

describe('the catalog', () => {
  it('gives no bare year and says what the native title is for', () => {
    const entry = animeEntry({
      isMain: true,
      data: { title: 'Foo', titleJapanese: 'フー', year: 2027 },
    })
    const texts = built({ events: ['trailer'] }, [entry]).input.catalog.map(
      (fact) => fact.text
    )
    expect(texts.join(' ')).not.toMatch(/is from \d{4}|\b20\d\d\b/)
    expect(texts.join(' ')).toContain('(in brackets only)')
  })
})

describe('dates a model words its own way', () => {
  it.each([
    'It was announced for 2027.',
    'The series is scheduled for 2027.',
    'It is set to arrive, coming in 2027.',
  ])('accepts "%s"', (text) => {
    expect(flags(text)).toEqual([])
  })

  it('calls nothing new that no headline calls new', () => {
    expect(flags('A fresh trailer was released.')).toEqual(['fresh'])
    expect(flags('A new trailer was released.')).toEqual(['new trailer'])
    const headlines = [{ source: 'A', title: 'Foo Reveals Second Trailer' }]
    expect(flags('A new trailer was released.', { headlines })).toEqual([])
  })
})

describe('theme songs', () => {
  const read = (over: object) =>
    mergeFacts([signal({ facts: facts({ events: ['music'], ...over }) })])

  it('needs the song or the artist, unless the source names none', () => {
    expect(hasKeyFact(read({}))).toBe(false)
    expect(hasKeyFact(read({ songs: ['Sou|Dear You|opening'] }))).toBe(true)
    expect(hasKeyFact(read({ unnamedSongs: true }))).toBe(true)
  })

  it('tells the writer the song and who sings it', () => {
    const story = built({
      events: ['music'],
      songs: ['Sou|Dear You|opening', 'Mono||ending', '<b>||'],
    })
    const texts = story.input.facts.map((fact) => fact.text)
    expect(texts).toContain('Opening song: "Dear You" by Sou.')
    expect(texts).toContain('Ending song by Mono.')
    expect(JSON.stringify(templateDraft(story)?.body)).toContain('Dear You')
  })
})

describe('the work of the headline', () => {
  const story = buildStoryInput({
    type: 'announcement',
    entries: [],
    signals: [
      signal({
        title: 'Night About Us Trailer Features Zed Vanta',
        facts: facts({ events: ['trailer'], eventWork: 'Night About Us' }),
      }),
    ],
  })
  const doubts = (text: string) =>
    headlineDoubts(story, {
      title: 'News',
      standfirst: 'A summary.',
      body: [{ type: 'paragraph', text }],
    } as NewsDraft)

  it('is no doubt by itself, anything else still is', () => {
    expect(doubts('A trailer of Night About Us came out.')).toEqual([])
    const flagged = checkNewsDraft(story.input, {
      headline: 'News',
      standfirst: 'A summary.',
      body: [
        {
          subheading: null,
          text: 'A trailer features Zed Vanta.',
          factIds: [],
        },
      ],
    })
    expect(flagged.map((flag) => flag.text)).toContain('Zed Vanta')
  })
})

describe('the review page', () => {
  it('merges the reasons of one text and names each fact once', () => {
    const rows = factRows([
      {
        sourceName: 'A',
        url: 'https://a.test',
        facts: { events: ['new-anime'], eventWork: 'Foo' },
      },
    ])
    const note = noteOf(
      [
        { code: 'headline', kind: 'name', quote: 'Foo' },
        { code: 'headline', kind: 'name', quote: 'Bar' },
      ],
      rows
    )
    expect(note.reasons).toHaveLength(1)
    expect(new Set(note.facts).size).toBe(note.facts.length)
    expect(rows.map((row) => row.value)).toContain('New anime')
    expect(JSON.stringify(rows)).not.toContain('new-anime')
  })
})
