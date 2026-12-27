import { checkNewsDraft } from '@ai/agents/news-writer/check-draft'
/** The second trial's failures, with invented names. */
import { describe, expect, it } from 'vitest'
import { animeEntry, signal } from '@news/__tests__/utils/story-material'
import { meaningFlags } from '@news/utils/news-meaning'
import { templateDraft } from '@news/utils/news-template'
import { noteOf } from '@news/utils/review-doubts'
import { factRows } from '@news/utils/review-view'
import { buildStoryInput } from '@news/utils/story-input'

const facts = (over: object) => ({
  language: 'en',
  labelled: true,
  eventWork: 'Foo',
  ...over,
})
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
  events: ['premiere' as const],
  relation: null,
  work: 'Foo',
  eventName: null,
  claims: [],
  catalogDates: [],
  dates: [{ role: 'premiere' as const, value: '2027', subject: 'Foo' }],
}
const flags = (text: string) =>
  meaningFlags(story, text, 0).map((flag) => flag.text)

describe('dates a model words its own way', () => {
  it.each([
    'It was announced for 2027.',
    'The series is scheduled for 2027.',
    'It is set to arrive, coming in 2027.',
  ])('accepts "%s"', (text) => {
    expect(flags(text)).toEqual([])
  })
})

describe('theme songs', () => {
  it('needs the song or the artist', () => {
    const isFound = (over: object) =>
      built({ events: ['music'], ...over }).main.isFound
    expect(isFound({})).toBe(false)
    expect(isFound({ songs: ['Sou|Dear You|opening'] })).toBe(true)
  })

  it('tells the writer the song and who sings it', () => {
    const story = built({
      events: ['music'],
      songs: ['Sou|Dear You|opening', 'Mono||ending', '<b>||'],
    })
    const texts = story.input.facts.map((fact) => fact.text)
    expect(texts).toContain(
      'The news: Sou performs "Dear You", the opening theme song of Foo and Mono performs the ending theme song of Foo.'
    )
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
  it('is a fact; another name of the headline is not', () => {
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
